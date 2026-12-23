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
	toDetails,
	uniqueSlug,
	weeklyHoursSchema,
} from '@tercero/shared';
import { communityOr404 } from '../communities/service.ts';
import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';
import { assertMove } from '../transitions.ts';
import { type Actor, recordEvent } from './events.ts';

/** The columns for what `input` names, with its JSON validated. Shared by create, edit and an approved suggestion. */
function toColumns(input: Partial<PlaceDetails>): Partial<PlaceRow> {
	const row: Partial<PlaceRow> = {};
	if (input.categorySlug !== undefined) row.categorySlug = input.categorySlug;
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

/**
 * Place lifecycle: PUBLISHED or REMOVED, and back, with one exception. A merged place (`mergedIntoId`
 * set) is final. It stays REMOVED, so it cannot be edited, republished, merged again, or receive suggestions or photos.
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

/** A place that can receive new content (a suggestion or a photo): it exists, is not merged, and is not removed. */
export async function placeForContent(ctx: Ctx, placeId: string) {
	const place = await placeOr404(ctx, placeId);
	assertNotMerged(place);
	if (place.status === 'REMOVED') throw new DomainError('CONFLICT', 'This place was removed');
	return place;
}

/** The address of a place follows its name. An old address stops working after a rename. */
const slugFor = (ctx: Ctx, communityId: string, name: string, id?: string) =>
	uniqueSlug(name, (slug) => ctx.repos.places.slugTaken(communityId, slug, id));

export async function createPlace(
	ctx: Ctx,
	communityId: string,
	details: PlaceDetails,
	createdById: string | null,
	actor: Actor,
) {
	await communityOr404(ctx, communityId);
	const slug = await slugFor(ctx, communityId, details.name);
	const place = await ctx.repos.places.create(
		communityId,
		{ ...(toColumns(details) as PlaceRow), slug },
		createdById,
	);
	await ctx.repos.places.markVerified(place.id);
	await recordEvent(ctx, place.id, 'CREATED', { after: details }, actor);
	return place;
}

/** The old values of exactly the fields and facts that `patch` changes, for history. */
function valuesBefore(current: PlaceDetails, patch: PlacePatch): Record<string, unknown> {
	const { attributes, ...fields } = patch;
	const before: Record<string, unknown> = {};
	for (const key of Object.keys(fields) as (keyof typeof fields)[]) before[key] = current[key];
	if (attributes)
		before.attributes = Object.fromEntries(
			Object.keys(attributes).map((key) => [key, current.attributes[key] ?? null]),
		);
	return before;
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
	const columns = toColumns(Object.fromEntries(changed.map((key) => [key, next[key]])));
	const slug = await slugFor(ctx, existing.communityId, next.name, placeId);
	const updated = await ctx.repos.places.update(placeId, {
		...columns,
		slug,
		verifiedAt: new Date(),
	});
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
 * community; the source is removed with a redirect pointer and everything attached moves to the target.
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
	if (target.status === 'REMOVED')
		throw new DomainError('CONFLICT', 'Cannot merge into a removed place');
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
