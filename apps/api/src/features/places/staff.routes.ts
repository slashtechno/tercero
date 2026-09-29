import { patchPlace, setPlaceStatus } from '@tercero/core';
import { placeListQuerySchema, placePatchSchema } from '@tercero/shared';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import type { AuthedEnv } from '../../http/context.ts';
import { param } from '../../http/params.ts';
import { validate } from '../../http/validate.ts';
import { requireCan } from '../../middleware/authz.ts';
import { serializePlace } from './serialize.ts';

async function inCommunity(
	c: { get(k: 'ctx'): AuthedEnv['Variables']['ctx'] },
	id: string,
	communityId: string,
) {
	const p = await c.get('ctx').repos.places.findById(id);
	if (!p || p.communityId !== communityId)
		throw new HTTPException(404, { message: 'Place not found' });
	return p;
}

/** Mounted at /staff/communities/:communityId/places. Staff edit directly; members go via suggestions. */
export const placesStaff = new Hono<AuthedEnv>()
	.use(requireCan('place:edit'))
	.get('/', validate('query', placeListQuerySchema), async (c) => {
		const ctx = c.get('ctx');
		const page = await ctx.repos.places.list(param(c, 'communityId'), c.req.valid('query'), {
			includeUnpublished: true,
		});
		return c.json({ ...page, items: page.items.map((p) => serializePlace(ctx, p)) });
	})
	.get('/:id', async (c) =>
		c.json(
			serializePlace(
				c.get('ctx'),
				await inCommunity(c, c.req.param('id'), param(c, 'communityId')),
			),
		),
	)
	.patch('/:id', validate('json', placePatchSchema), async (c) => {
		const ctx = c.get('ctx');
		const p = await inCommunity(c, c.req.param('id'), param(c, 'communityId'));
		return c.json(serializePlace(ctx, await patchPlace(ctx, p.id, c.req.valid('json'))));
	})
	.post(
		'/:id/status',
		requireCan('place:archive'),
		validate('json', z.object({ status: z.enum(['PUBLISHED', 'ARCHIVED', 'CLOSED']) })),
		async (c) => {
			const p = await inCommunity(c, c.req.param('id'), param(c, 'communityId'));
			return c.json(await setPlaceStatus(c.get('ctx'), p.id, c.req.valid('json').status));
		},
	);
