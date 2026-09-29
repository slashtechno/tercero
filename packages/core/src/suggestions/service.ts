import { distanceKm, type SuggestionInput, suggestionInputSchema } from '@tercero/shared';
import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';
import { notify } from '../notifications/service.ts';
import type { Actor } from '../places/events.ts';
import { createPlace, patchPlace, setPlaceStatus } from '../places/service.ts';

const TRUST_PER_APPROVAL = 1;

export async function submitSuggestion(ctx: Ctx, input: SuggestionInput, submittedById: string) {
	let communityId: string;
	let placeId: string | null = null;
	if (input.type === 'NEW_PLACE') {
		const community = await ctx.repos.communities.findById(input.communityId);
		if (!community) throw new DomainError('NOT_FOUND', 'Community not found');
		communityId = community.id;
	} else {
		const place = await ctx.repos.places.findById(input.placeId);
		if (!place) throw new DomainError('NOT_FOUND', 'Place not found');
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

export async function reviewSuggestion(
	ctx: Ctx,
	suggestionId: string,
	review: { decision: 'APPROVED' | 'REJECTED'; note: string; reviewedById: string | null },
) {
	const s = await ctx.repos.suggestions.findById(suggestionId);
	if (!s) throw new DomainError('NOT_FOUND', 'Suggestion not found');
	if (s.status !== 'PENDING')
		throw new DomainError('CONFLICT', `Suggestion is already ${s.status}`);

	let placeId = s.placeId;
	if (review.decision === 'APPROVED') {
		placeId = await applyPayload(ctx, s, { userId: review.reviewedById, suggestionId: s.id });
		if (s.submittedById) await ctx.repos.users.bumpTrust(s.submittedById, TRUST_PER_APPROVAL);
	}
	const reviewed = await ctx.repos.suggestions.review(suggestionId, {
		status: review.decision,
		reviewedById: review.reviewedById,
		reviewNote: review.note,
		...(placeId && { placeId }),
	});
	if (s.submittedById && s.submittedById !== review.reviewedById) {
		const place = placeId ? await ctx.repos.places.findById(placeId) : null;
		const community = await ctx.repos.communities.findById(s.communityId);
		await notify(ctx, s.submittedById, {
			kind: 'suggestion_reviewed',
			payload: {
				suggestionId: s.id,
				type: s.type,
				decision: review.decision,
				reviewNote: review.note,
				communitySlug: community?.slug ?? '',
				placeSlug: review.decision === 'APPROVED' ? (place?.slug ?? null) : null,
				placeName: place?.name ?? (s.payload as { name?: string }).name ?? 'a place',
			},
		});
	}
	return reviewed;
}

/** Max suggestions per bulk review request. */
export const BULK_REVIEW_LIMIT = 50;

/**
 * Reviews several suggestions with the same decision. Each one is independent: a failure (already reviewed,
 * invalid payload) is reported for that id and the rest continue. Callers must scope ids to a community first.
 */
export async function reviewSuggestions(
	ctx: Ctx,
	ids: string[],
	review: { decision: 'APPROVED' | 'REJECTED'; note: string; reviewedById: string | null },
) {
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

export async function withdrawSuggestion(ctx: Ctx, suggestionId: string) {
	const s = await ctx.repos.suggestions.findById(suggestionId);
	if (!s) throw new DomainError('NOT_FOUND', 'Suggestion not found');
	if (s.status !== 'PENDING')
		throw new DomainError('CONFLICT', 'Only pending suggestions can be withdrawn');
	return ctx.repos.suggestions.withdraw(suggestionId);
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
