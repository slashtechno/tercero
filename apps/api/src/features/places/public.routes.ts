import { DomainError, listPlaces, recentCheckIns } from '@tercero/core';
import { isOpenAt, parseHours, placeListQuerySchema } from '@tercero/shared';
import { Hono } from 'hono';
import type { AppEnv } from '../../http/context.ts';
import { param } from '../../http/params.ts';
import { validate } from '../../http/validate.ts';
import { communityOr404 } from '../communities/lookup.ts';
import { serializePlace } from './serialize.ts';

/** Mounted at /public/communities/:communitySlug/places */
export const placesPublic = new Hono<AppEnv>()
	.get('/', validate('query', placeListQuerySchema), async (c) => {
		const ctx = c.get('ctx');
		const community = await communityOr404(ctx, param(c, 'communitySlug'));
		const page = await listPlaces(ctx, community, c.req.valid('query'));
		return c.json({ ...page, items: page.items.map((p) => serializePlace(ctx, p)) });
	})
	.get('/:placeSlug', async (c) => {
		const ctx = c.get('ctx');
		const community = await communityOr404(ctx, param(c, 'communitySlug'));
		const place = await ctx.repos.places.findBySlug(community.id, c.req.param('placeSlug'));
		// Merged duplicates answer 404 with the new slug so old links (and the web load) can redirect.
		if (place?.mergedInto)
			throw new DomainError('NOT_FOUND', 'Place was merged', { movedTo: place.mergedInto.slug });
		if (!place || place.status === 'ARCHIVED')
			throw new DomainError('NOT_FOUND', 'Place not found');
		const principal = c.get('principal');
		const favorited = principal
			? (await ctx.repos.favorites.idsForUser(principal.userId)).includes(place.id)
			: false;
		return c.json({
			...serializePlace(ctx, place),
			favorited,
			openNow: isOpenAt(parseHours(place.hours), new Date(), community.timezone),
			recentCheckIns: await recentCheckIns(ctx, place.id),
		});
	});
