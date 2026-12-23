import { type PlaceRow, Prisma } from '@tercero/db';
import {
	applyPlacePatch,
	diffPlace,
	factsSchema,
	type PlaceDetails,
	type PlacePatch,
	type PlaceStatus,
	placeTextFields,
	pruneExceptions,
	uniqueSlug,
	weeklyHoursSchema,
} from '@tercero/shared';
import { communityOr404 } from '../communities/service.ts';
import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';
import { assertMove } from '../transitions.ts';
import { toDetails, valuesBefore } from './details.ts';
import { type Actor, recordEvent } from './events.ts';

/** Plain columns that need no lookup. */
function scalarColumns(input: Partial<PlaceDetails>): Partial<PlaceRow> {
	const row: Partial<PlaceRow> = {};
	for (const key of placeTextFields) if (input[key] !== undefined) row[key] = input[key];
	if (input.location) {
		row.lat = input.location.lat;
		row.lng = input.location.lng;
	}
	if (input.attributes !== undefined) row.attributes = factsSchema.parse(input.attributes);
	if (input.hours !== undefined)
		row.hours =
			input.hours === null ? Prisma.DbNull : pruneExceptions(weeklyHoursSchema.parse(input.hours));
	return row;
}

/** Resolves slugs → ids and validates JSON; shared by create, patch, and suggestion apply. */
async function resolveDetails(ctx: Ctx, input: Partial<PlaceDetails>) {
	const row = scalarColumns(input);
	if (input.categorySlug !== undefined) {
		const category = await ctx.repos.taxonomy.findCategoryBySlug(input.categorySlug);
		if (!category) throw new DomainError('INVALID', `Unknown category "${input.categorySlug}"`);
		row.categoryId = category.id;
	}
	let tagIds: string[] | undefined;
	if (input.tagSlugs !== undefined) {
		const tags = await ctx.repos.taxonomy.findTagsBySlugs(input.tagSlugs);
		const missing = input.tagSlugs.filter((s) => !tags.some((t) => t.slug === s));
		if (missing.length) throw new DomainError('INVALID', 'Unknown tags', { missing });
		tagIds = tags.map((t) => t.id);
	}
	return { row, tagIds };
}

/**
 * Place lifecycle: PUBLISHED, CLOSED and ARCHIVED move freely, with one exception. A merged place (`mergedIntoId`
 * set) is final. It stays ARCHIVED, so it cannot be edited, republished, merged again, or receive suggestions or photos.
 */
export function assertNotMerged(place: { mergedIntoId: string | null }) {
	if (place.mergedIntoId)
		throw new DomainError('CONFLICT', 'This place was merged into another place');
}

export async function placeOr404(ctx: Ctx, placeId: string) {
	const place = await ctx.repos.places.findById(placeId);
	if (!place) throw new DomainError('NOT_FOUND', 'Place not found');
	return place;
}

/** A place that can receive new content (a suggestion or a photo): it exists, is not merged, and is not archived. */
export async function placeForContent(ctx: Ctx, placeId: string) {
	const place = await placeOr404(ctx, placeId);
	assertNotMerged(place);
	if (place.status === 'ARCHIVED') throw new DomainError('CONFLICT', 'This place is archived');
	return place;
}

export async function createPlace(
	ctx: Ctx,
	communityId: string,
	details: PlaceDetails,
	createdById: string | null,
	actor: Actor,
) {
	await communityOr404(ctx, communityId);
	const { row, tagIds } = await resolveDetails(ctx, details);
	const slug = await uniqueSlug(details.name, (s) => ctx.repos.places.slugExists(communityId, s));
	const place = await ctx.repos.places.create(
		communityId,
		{ ...(row as PlaceRow), slug },
		tagIds ?? [],
		createdById,
	);
	await ctx.repos.places.markVerified(place.id);
	await recordEvent(ctx, place.id, 'CREATED', { after: details }, actor);
	return place;
}

/**
 * Applies a partial update. Only what differs from the place as it is now is written and recorded (before/after), so a
 * patch made against an older version changes the fields it names and nothing else.
 */
export async function patchPlace(ctx: Ctx, placeId: string, patch: PlacePatch, actor: Actor) {
	const existing = await placeOr404(ctx, placeId);
	assertNotMerged(existing);
	const current = toDetails(existing);
	const next = applyPlacePatch(current, patch);
	const change = diffPlace(current, next);
	const changed = Object.keys(change) as (keyof PlaceDetails)[];
	const { row, tagIds } = await resolveDetails(
		ctx,
		Object.fromEntries(changed.map((key) => [key, next[key]])),
	);
	const updated = await ctx.repos.places.update(
		placeId,
		{ ...row, verifiedAt: new Date() },
		tagIds,
	);
	if (changed.length)
		await recordEvent(
			ctx,
			placeId,
			'UPDATED',
			{ before: valuesBefore(current, change), after: change },
			actor,
		);
	return updated;
}

export async function setPlaceStatus(ctx: Ctx, placeId: string, status: PlaceStatus, actor: Actor) {
	const existing = await placeOr404(ctx, placeId);
	assertNotMerged(existing);
	if (existing.status === status) return existing;
	assertMove('place', existing.status, status);
	const updated = await ctx.repos.places.setStatus(placeId, status);
	await recordEvent(ctx, placeId, 'STATUS_CHANGED', { from: existing.status, to: status }, actor);
	return updated;
}

/**
 * Hard delete. The database removes everything that belongs to the place, and the duplicates merged into it (`onDelete:
 * Cascade` in the schema). The records go first, so a storage outage cannot block the delete. A file that fails to delete
 * stays in the bucket until Admin → Maintenance removes it.
 */
export async function deletePlace(ctx: Ctx, placeId: string) {
	await placeOr404(ctx, placeId);
	const keys = await ctx.repos.images.keysForPlace(placeId);
	await ctx.repos.places.delete(placeId);
	const results = await Promise.allSettled(keys.map((k) => ctx.storage.delete(k.storageKey)));
	for (const r of results)
		if (r.status === 'rejected') console.error('photo storage delete failed', r.reason);
}

/**
 * Staff merge of a duplicate (`sourceId`) into the place that stays (`targetId`). Both must be in the same
 * community; the source is archived with a redirect pointer and everything attached moves to the target.
 */
export async function mergePlaces(ctx: Ctx, sourceId: string, targetId: string, actor: Actor) {
	if (sourceId === targetId) throw new DomainError('INVALID', 'Cannot merge a place into itself');
	const [source, target] = await Promise.all([
		placeOr404(ctx, sourceId),
		placeOr404(ctx, targetId),
	]);
	if (source.communityId !== target.communityId)
		throw new DomainError('INVALID', 'These places are in different cities');
	if (source.mergedIntoId) throw new DomainError('CONFLICT', 'Place was already merged');
	// A merged place cannot be a target: two merged places could point at each other and links would loop.
	assertNotMerged(target);
	if (target.status === 'ARCHIVED')
		throw new DomainError('CONFLICT', 'Cannot merge into an archived place');
	await ctx.repos.places.mergeInto(sourceId, targetId);
	await recordEvent(
		ctx,
		sourceId,
		'MERGED',
		{ role: 'source', otherPlaceId: targetId, otherName: target.name },
		actor,
	);
	await recordEvent(
		ctx,
		targetId,
		'MERGED',
		{ role: 'target', otherPlaceId: sourceId, otherName: source.name },
		actor,
	);
	return placeOr404(ctx, targetId);
}
