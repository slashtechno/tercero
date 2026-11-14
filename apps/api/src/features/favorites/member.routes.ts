import { paginationSchema, placeIdParam } from '@tercero/shared';
import { Hono } from 'hono';
import type { AuthedEnv } from '../../http/context.ts';
import { jsonPage } from '../../http/page.ts';
import { validate } from '../../http/validate.ts';
import { serializePlace } from '../places/serialize.ts';

/** Mounted at /me/favorites */
export const favoritesMember = new Hono<AuthedEnv>()
	.get('/', validate('query', paginationSchema), async (c) => {
		const ctx = c.get('ctx');
		const page = await ctx.repos.favorites.list(c.get('principal').userId, c.req.valid('query'));
		return c.json(
			jsonPage(page, (f) => ({
				createdAt: f.createdAt,
				place: serializePlace(ctx, f.place, true),
			})),
		);
	})
	.put('/:placeId', validate('param', placeIdParam), async (c) => {
		await c.get('ctx').repos.favorites.add(c.get('principal').userId, c.req.valid('param').placeId);
		return c.json({ favorited: true });
	})
	.delete('/:placeId', validate('param', placeIdParam), async (c) => {
		await c
			.get('ctx')
			.repos.favorites.remove(c.get('principal').userId, c.req.valid('param').placeId);
		return c.json({ favorited: false });
	});
