import {
	applyPlacePatch,
	diffPlace,
	type PlacePatch,
	type SuggestionInput,
	suggestionInputSchema,
} from '@tercero/shared';
import { communityOr404 } from '../communities/service.ts';
import { type Ctx, scopedCtx } from '../context.ts';
import { DomainError } from '../errors.ts';
import { assertUnderQuota, withUserLock } from '../guards.ts';
import { notify } from '../notifications/service.ts';
import { toDetails } from '../places/details.ts';
import type { Actor } from '../places/events.ts';
import { createPlace, patchPlace, placeForContent, setPlaceStatus } from '../places/service.ts';
import { assertMove } from '../transitions.ts';
import { suggestionChecks } from './checks.ts';

/** Most suggestions a member may have waiting for review at once (cheap abuse limit; no in-memory rate limiter). */
export const MAX_PENDING_SUGGESTIONS = 20;

export async function submitSuggestion(ctx: Ctx, input: SuggestionInput, submittedById: string) {
	let communityId: string;
	let placeId: string | null = null;
	if (input.type === 'NEW_PLACE') {
		communityId = (await communityOr404(ctx, input.communityId)).id;
	} else {
		const place = await placeForContent(ctx, input.placeId);
		communityId = place.communityId;
		placeId = place.id;
	}
	return withUserLock(ctx, submittedById, async (locked) => {
		assertUnderQuota(
			await locked.repos.suggestions.countPending(submittedById),
			MAX_PENDING_SUGGESTIONS,
			'suggestions',
		);
		return locked.repos.suggestions.create({
			communityId,
			placeId,
			type: input.type,
			payload: input.payload,
			note: input.note,
			submittedById,
		});
	});
}

/**
 * Applies a suggestion's payload. One branch per suggestion type — extend here when adding a type.
 * Returns the resulting placeId (new or existing).
 */
async function applyPayload(
	ctx: Ctx,
	s: {
		type: string;
		payload: unknown;
		placeId: string | null;
		communityId: string;
		submittedById: string | null;
	},
	actor: Actor,
) {
	const parsed = suggestionInputSchema.parse({
		...(s as object),
		type: s.type,
		payload: s.payload,
	});
	switch (parsed.type) {
		case 'NEW_PLACE': {
			const place = await createPlace(ctx, s.communityId, parsed.payload, s.submittedById, actor);
			return place.id;
		}
		case 'UPDATE_PLACE':
			await patchPlace(ctx, parsed.placeId, parsed.payload, actor);
			return parsed.placeId;
		case 'REPORT_CLOSED':
			await setPlaceStatus(ctx, parsed.placeId, 'CLOSED', actor);
			return parsed.placeId;
	}
}

type Decision = { decision: 'APPROVED' | 'REJECTED'; note: string; reviewedById: string | null };
/** `payload`: the moderator's corrected version, applied instead of the member's. */
type Review = Decision & { payload?: Record<string, unknown> };
type StoredSuggestion = NonNullable<Awaited<ReturnType<Ctx['repos']['suggestions']['findById']>>>;

/** Tells the submitter about the decision (not when they reviewed their own suggestion). */
async function notifySubmitter(
	ctx: Ctx,
	s: StoredSuggestion,
	review: Decision,
	placeId: string | null,
	edited: boolean,
) {
	if (!s.submittedById || s.submittedById === review.reviewedById) return;
	const place = placeId ? await ctx.repos.places.findById(placeId) : null;
	await notify(ctx, s.submittedById, {
		kind: 'suggestion_reviewed',
		payload: {
			suggestionId: s.id,
			type: s.type,
			decision: review.decision,
			reviewNote: review.note,
			edited,
			communitySlug: s.community.slug,
			placeSlug: review.decision === 'APPROVED' ? (place?.slug ?? null) : null,
			placeName: place?.name ?? (s.payload as { name?: string }).name ?? 'a place',
		},
	});
}

/**
 * The moderator's version of a suggestion, checked against its type. Undefined when there is none, or when it leads to
 * the same place as the member's, so "approved with changes" is only ever true.
 */
async function correctedPayload(ctx: Ctx, s: StoredSuggestion, review: Review) {
	if (!review.payload) return undefined;
	if (review.decision !== 'APPROVED')
		throw new DomainError('INVALID', 'Only an approval can carry changes');
	if (s.type === 'REPORT_CLOSED')
		throw new DomainError('INVALID', 'A closure report has nothing to edit');
	const parse = (payload: unknown) => suggestionInputSchema.parse({ ...s, payload }).payload;
	const corrected = parse(review.payload);
	if (Object.keys(corrected).length === 0)
		throw new DomainError('INVALID', 'Nothing is left to apply. Reject the suggestion instead.');
	const original = parse(s.payload);
	const place = s.placeId ? await ctx.repos.places.findById(s.placeId) : null;
	if (!place) return JSON.stringify(corrected) === JSON.stringify(original) ? undefined : corrected;
	// The form sends only what differs from the place today, so compare results, not the two patches.
	const result = (patch: unknown) => applyPlacePatch(toDetails(place), patch as PlacePatch);
	const differs = Object.keys(diffPlace(result(original), result(corrected))).length > 0;
	return differs ? corrected : undefined;
}

export async function suggestionOr404(ctx: Ctx, id: string) {
	const suggestion = await ctx.repos.suggestions.findById(id);
	if (!suggestion) throw new DomainError('NOT_FOUND', 'Suggestion not found');
	return suggestion;
}

export async function reviewSuggestion(ctx: Ctx, suggestionId: string, review: Review) {
	const s = await suggestionOr404(ctx, suggestionId);
	assertMove('suggestion', s.status, review.decision);
	const corrected = await correctedPayload(ctx, s, review);
	// One transaction: the decision and what it changes are saved together or not at all.
	const placeId = await ctx.db.$transaction(async (tx) => {
		const scoped = scopedCtx(ctx, tx);
		// Claim first (PENDING → decision in one conditional write) so a double click or a concurrent bulk review
		// cannot apply the same suggestion twice.
		const claimed = await scoped.repos.suggestions.claimForReview(suggestionId, {
			status: review.decision,
			reviewedById: review.reviewedById,
			reviewNote: review.note,
		});
		if (!claimed) throw new DomainError('CONFLICT', 'Someone already reviewed this suggestion');
		if (review.decision === 'REJECTED') return s.placeId;
		const applied = await applyPayload(
			scoped,
			{ ...s, payload: corrected ?? s.payload },
			{ userId: review.reviewedById, suggestionId: s.id },
		);
		if (applied !== s.placeId || corrected)
			await scoped.repos.suggestions.recordApplied(suggestionId, {
				placeId: applied,
				appliedPayload: corrected,
			});
		return applied;
	});
	await notifySubmitter(ctx, s, review, placeId, corrected !== undefined);
	return (await ctx.repos.suggestions.findById(suggestionId)) as StoredSuggestion;
}

async function assertNothingToCheck(ctx: Ctx, id: string) {
	const s = await ctx.repos.suggestions.findById(id);
	if (s && (await suggestionChecks(ctx, s)).length)
		throw new DomainError('CONFLICT', 'Open it to review: something needs a look');
}

/** Max suggestions per bulk review request. */
export const BULK_REVIEW_LIMIT = 50;

/**
 * Reviews several suggestions with the same decision. Each one is independent: a failure (already reviewed,
 * invalid payload) is reported for that id and the rest continue. An approval leaves suggestions that have a check
 * (`suggestionChecks`) waiting: nobody has read those yet.
 */
export async function reviewSuggestions(ctx: Ctx, ids: string[], review: Decision) {
	if (ids.length > BULK_REVIEW_LIMIT)
		throw new DomainError('INVALID', `At most ${BULK_REVIEW_LIMIT} at a time`);
	const results: { id: string; ok: boolean; error?: string }[] = [];
	for (const id of ids) {
		try {
			if (review.decision === 'APPROVED') await assertNothingToCheck(ctx, id);
			await reviewSuggestion(ctx, id, review);
			results.push({ id, ok: true });
		} catch (err) {
			results.push({ id, ok: false, error: err instanceof Error ? err.message : 'Failed' });
		}
	}
	return results;
}

/** Withdraw is the submitter's own action (moderators reject instead). */
export async function withdrawSuggestion(ctx: Ctx, suggestionId: string, userId: string) {
	const s = await suggestionOr404(ctx, suggestionId);
	if (s.submittedById !== userId) throw new DomainError('FORBIDDEN', 'Not allowed');
	if (!(await ctx.repos.suggestions.withdraw(suggestionId)))
		throw new DomainError('CONFLICT', 'Only pending suggestions can be withdrawn');
	return { id: suggestionId, status: 'WITHDRAWN' as const };
}
