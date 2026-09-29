import type { PlaceRow } from '@tercero/db';
import { amenitiesSchema, type PlaceDetails, type PlacePatch, uniqueSlug } from '@tercero/shared';
import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';

/** Resolves slugs → ids and validates JSON; shared by create, patch, and suggestion apply. */
async function resolveDetails(ctx: Ctx, input: PlacePatch) {
	const row: Partial<PlaceRow> = {};
	if (input.name !== undefined) row.name = input.name;
	if (input.description !== undefined) row.description = input.description;
	if (input.address !== undefined) row.address = input.address;
	if (input.website !== undefined) row.website = input.website;
	if (input.phone !== undefined) row.phone = input.phone;
	if (input.location) {
		row.lat = input.location.lat;
		row.lng = input.location.lng;
	}
	if (input.attributes !== undefined) row.attributes = amenitiesSchema.parse(input.attributes);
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

export async function createPlace(
	ctx: Ctx,
	communityId: string,
	details: PlaceDetails,
	createdById: string | null,
) {
	const community = await ctx.repos.communities.findById(communityId);
	if (!community) throw new DomainError('NOT_FOUND', 'Community not found');
	const { row, tagIds } = await resolveDetails(ctx, details);
	const slug = await uniqueSlug(details.name, (s) => ctx.repos.places.slugExists(communityId, s));
	return ctx.repos.places.create(
		communityId,
		{ ...(row as PlaceRow), slug },
		tagIds ?? [],
		createdById,
	);
}

export async function patchPlace(ctx: Ctx, placeId: string, patch: PlacePatch) {
	const existing = await ctx.repos.places.findById(placeId);
	if (!existing) throw new DomainError('NOT_FOUND', 'Place not found');
	const { row, tagIds } = await resolveDetails(ctx, patch);
	return ctx.repos.places.update(placeId, row, tagIds);
}

export async function setPlaceStatus(
	ctx: Ctx,
	placeId: string,
	status: 'PUBLISHED' | 'ARCHIVED' | 'CLOSED',
) {
	const existing = await ctx.repos.places.findById(placeId);
	if (!existing) throw new DomainError('NOT_FOUND', 'Place not found');
	return ctx.repos.places.setStatus(placeId, status);
}

/** Hard delete: removes storage objects first so nothing is orphaned in the bucket. */
export async function deletePlace(ctx: Ctx, placeId: string) {
	const existing = await ctx.repos.places.findById(placeId);
	if (!existing) throw new DomainError('NOT_FOUND', 'Place not found');
	const keys = await ctx.repos.images.keysForPlace(placeId);
	await Promise.all(keys.map((k) => ctx.storage.delete(k.storageKey)));
	await ctx.repos.places.delete(placeId);
}
