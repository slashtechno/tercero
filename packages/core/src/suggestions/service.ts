import { distanceKm, type SuggestionInput, suggestionInputSchema } from '@tercero/shared';
import { communityOr404 } from '../communities/service.ts';
import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';
import { notify } from '../notifications/service.ts';
import type { Actor } from '../places/events.ts';
import {
	assertNotMerged,
	createPlace,
	patchPlace,
	placeOr404,
	setPlaceStatus,
} from '../places/service.ts';
import { assertMove } from '../transitions.ts';

const TRUST_PER_APPROVAL = 1;
/** Most suggestions a member may have waiting for review at once (cheap abuse limit; no in-memory rate limiter). */
export const MAX_PENDING_SUGGESTIONS = 20;

export async function submitSuggestion(ctx: Ctx, input: SuggestionInput, submittedById: string) {
	if ((await ctx.repos.suggestions.countPending(submittedById)) >= MAX_PENDING_SUGGESTIONS)
		throw new DomainError(
			'RATE_LIMITED',
			`You have ${MAX_PENDING_SUGGESTIONS} suggestions waiting for review. Please try again once some are reviewed.`,
		);
	let communityId: string;
	let placeId: string | null = null;
	if (input.type === 'NEW_PLACE') {
		communityId = (await communityOr404(ctx, input.communityId)).id;
	} else {
		const place = await placeOr404(ctx, input.placeId);
		assertNotMerged(place);
		if (place.status === 'ARCHIVED') throw new DomainError('CONFLICT', 'This place is archived');
		communityId = place.communityId;
		placeId = place.id;
	}
	return ctx.repos.suggestions.create({
		communityId,
		placeId,
		type: input.type,
		payload: input.payload,
		note: input.note,
		submittedById,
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

type Review = { decision: 'APPROVED' | 'REJECTED'; note: string; reviewedById: string | null };
type StoredSuggestion = NonNullable<Awaited<ReturnType<Ctx['repos']['suggestions']['findById']>>>;

/** Tells the submitter about the decision (not when they reviewed their own suggestion). */
async function notifySubmitter(
	ctx: Ctx,
	s: StoredSuggestion,
	review: Review,
	placeId: string | null,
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
			communitySlug: s.community.slug,
			placeSlug: review.decision === 'APPROVED' ? (place?.slug ?? null) : null,
			placeName: place?.name ?? (s.payload as { name?: string }).name ?? 'a place',
		},
	});
}

export async function reviewSuggestion(ctx: Ctx, suggestionId: string, review: Review) {
	const s = await ctx.repos.suggestions.findById(suggestionId);
	if (!s) throw new DomainError('NOT_FOUND', 'Suggestion not found');
	assertMove('suggestion', s.status, review.decision);
	// Claim first (PENDING → decision in one conditional write) so a double click or a concurrent bulk review
	// cannot apply the same suggestion twice.
	const claimed = await ctx.repos.suggestions.claimForReview(suggestionId, {
		status: review.decision,
		reviewedById: review.reviewedById,
		reviewNote: review.note,
	});
	if (!claimed) {
		const now = await ctx.repos.suggestions.findById(suggestionId);
		throw new DomainError('CONFLICT', `Suggestion is already ${now?.status ?? 'reviewed'}`);
	}

	let placeId = s.placeId;
	if (review.decision === 'APPROVED') {
		try {
			placeId = await applyPayload(ctx, s, { userId: review.reviewedById, suggestionId: s.id });
		} catch (err) {
			await ctx.repos.suggestions.unclaim(suggestionId);
			throw err;
		}
		if (placeId !== s.placeId) await ctx.repos.suggestions.setPlace(suggestionId, placeId);
		if (s.submittedById) await ctx.repos.users.bumpTrust(s.submittedById, TRUST_PER_APPROVAL);
	}
	await notifySubmitter(ctx, s, review, placeId);
	return (await ctx.repos.suggestions.findById(suggestionId)) as StoredSuggestion;
}

/** Max suggestions per bulk review request. */
export const BULK_REVIEW_LIMIT = 50;

/**
 * Reviews several suggestions with the same decision. Each one is independent: a failure (already reviewed,
 * invalid payload) is reported for that id and the rest continue. Callers must scope ids to a community first.
 */
export async function reviewSuggestions(ctx: Ctx, ids: string[], review: Review) {
	if (ids.length > BULK_REVIEW_LIMIT)
		throw new DomainError('INVALID', `At most ${BULK_REVIEW_LIMIT} at a time`);
	const results: { id: string; ok: boolean; error?: string }[] = [];
	for (const id of ids) {
		try {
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
	const s = await ctx.repos.suggestions.findById(suggestionId);
	if (!s) throw new DomainError('NOT_FOUND', 'Suggestion not found');
	if (s.submittedById !== userId) throw new DomainError('FORBIDDEN', 'Not allowed');
	if (!(await ctx.repos.suggestions.withdraw(suggestionId)))
		throw new DomainError('CONFLICT', 'Only pending suggestions can be withdrawn');
	return { id: suggestionId, status: 'WITHDRAWN' as const };
}

/** Existing published places that look like the same venue as a NEW_PLACE suggestion. */
export async function findLikelyDuplicates(
	ctx: Ctx,
	communityId: string,
	details: { name: string; location: { lat: number; lng: number } },
) {
	const nearby = await ctx.repos.places.nearby(communityId, details.location, 0.5);
	const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
	return nearby
		.map((p) => ({
			...p,
			distanceKm: distanceKm(details.location, p),
			sameName: norm(p.name) === norm(details.name),
		}))
		.filter((p) => p.sameName || p.distanceKm < 0.05)
		.sort((a, b) => a.distanceKm - b.distanceKm);
}
