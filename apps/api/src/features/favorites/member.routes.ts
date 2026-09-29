import { placeIdParam } from '@tercero/shared';
import { Hono } from 'hono';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';
import { serializePlace } from '../places/serialize.ts';

/** Mounted at /me/favorites */
export const favoritesMember = new Hono<AuthedEnv>()
	.get('/', async (c) => {
		const ctx = c.get('ctx');
		const rows = await ctx.repos.favorites.list(c.get('principal').userId);
		return c.json(
			rows.map((f) => ({ createdAt: f.createdAt, place: serializePlace(ctx, f.place) })),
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
