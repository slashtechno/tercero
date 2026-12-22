import {
	communityBySlugOr404,
	DomainError,
	filterOptions,
	findLikelyDuplicates,
	listPins,
	listPlaces,
	recentCheckIns,
} from '@tercero/core';
import {
	openStatus,
	parseHours,
	placeListQuerySchema,
	placePinsQuerySchema,
	similarPlacesQuerySchema,
} from '@tercero/shared';
import { Hono } from 'hono';
import type { AppEnv } from '../../http/context.ts';
import { param } from '../../http/params.ts';
import { validate } from '../../http/validate.ts';
import { serializePlace } from './serialize.ts';

/** Mounted at /public/places: places from every city. `communityId` or `within` (a box on the map) narrows them. */
export const placesPublic = new Hono<AppEnv>()
	.get('/', validate('query', placeListQuerySchema), async (c) => {
		const ctx = c.get('ctx');
		const page = await listPlaces(ctx, c.req.valid('query'));
		return c.json({ ...page, items: page.items.map((p) => serializePlace(ctx, p)) });
	})
	// Every match for the map, in one light list.
	.get('/pins', validate('query', placePinsQuerySchema), async (c) =>
		c.json(await listPins(c.get('ctx'), c.req.valid('query'))),
	)
	.get('/filters', async (c) => c.json(await filterOptions(c.get('ctx'))));

/** Mounted at /public/communities/:communitySlug/similar-places: is the place someone is about to add already listed? */
export const similarPlacesPublic = new Hono<AppEnv>().get(
	'/',
	validate('query', similarPlacesQuerySchema),
	async (c) => {
		const ctx = c.get('ctx');
		const community = await communityBySlugOr404(ctx, param(c, 'communitySlug'));
		const { name, ...location } = c.req.valid('query');
		return c.json(await findLikelyDuplicates(ctx, community.id, { name, location }));
	},
);

/** Mounted at /public/communities/:communitySlug/places: one place, by its address on the web. */
export const placePublic = new Hono<AppEnv>().get('/:placeSlug', async (c) => {
	const ctx = c.get('ctx');
	const community = await communityBySlugOr404(ctx, param(c, 'communitySlug'));
	const place = await ctx.repos.places.findBySlug(community.id, c.req.param('placeSlug'));
	// Merged duplicates answer 404 with the new slug so old links (and the web load) can redirect.
	if (place?.mergedInto)
		throw new DomainError('NOT_FOUND', 'Place was merged', { movedTo: place.mergedInto.slug });
	if (!place || place.status === 'ARCHIVED') throw new DomainError('NOT_FOUND', 'Place not found');
	const principal = c.get('principal');
	const favorited = principal
		? await ctx.repos.favorites.isFavorite(principal.userId, place.id)
		: false;
	return c.json({
		...serializePlace(ctx, place),
		favorited,
		opening: openStatus(parseHours(place.hours), new Date(), community.timezone),
		recentCheckIns: await recentCheckIns(ctx, place.id),
	});
});
