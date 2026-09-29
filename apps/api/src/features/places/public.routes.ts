import { placeListQuerySchema } from '@tercero/shared';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { AppEnv } from '../../http/context.ts';
import { param } from '../../http/params.ts';
import { validate } from '../../http/validate.ts';
import { serializePlace } from './serialize.ts';

async function communityOr404(c: { get(k: 'ctx'): AppEnv['Variables']['ctx'] }, slug: string) {
	const community = await c.get('ctx').repos.communities.findBySlug(slug);
	if (!community) throw new HTTPException(404, { message: 'Community not found' });
	return community;
}

/** Mounted at /public/communities/:communitySlug/places */
export const placesPublic = new Hono<AppEnv>()
	.get('/', validate('query', placeListQuerySchema), async (c) => {
		const ctx = c.get('ctx');
		const community = await communityOr404(c, param(c, 'communitySlug'));
		const page = await ctx.repos.places.list(community.id, c.req.valid('query'));
		return c.json({ ...page, items: page.items.map((p) => serializePlace(ctx, p)) });
	})
	.get('/:placeSlug', async (c) => {
		const ctx = c.get('ctx');
		const community = await communityOr404(c, param(c, 'communitySlug'));
		const place = await ctx.repos.places.findBySlug(community.id, c.req.param('placeSlug'));
		if (!place || place.status === 'ARCHIVED')
			throw new HTTPException(404, { message: 'Place not found' });
		const principal = c.get('principal');
		const favorited = principal
			? (await ctx.repos.favorites.idsForUser(principal.userId)).includes(place.id)
			: false;
		return c.json({ ...serializePlace(ctx, place), favorited });
	});
