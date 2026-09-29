import { deleteImage } from '@tercero/core';
import { imageModerationSchema } from '@tercero/shared';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import type { AuthedEnv } from '../../http/context.ts';
import { param } from '../../http/params.ts';
import { validate } from '../../http/validate.ts';
import { requireCan } from '../../middleware/authz.ts';
import { serializeImage } from '../places/serialize.ts';

async function inCommunity(
	c: { get(k: 'ctx'): AuthedEnv['Variables']['ctx'] },
	id: string,
	communityId: string,
) {
	const img = await c.get('ctx').repos.images.findById(id);
	if (!img || img.place.communityId !== communityId)
		throw new HTTPException(404, { message: 'Image not found' });
	return img;
}

/** Mounted at /staff/communities/:communityId/images */
export const imagesStaff = new Hono<AuthedEnv>()
	.use(requireCan('image:moderate'))
	.get('/pending', async (c) => {
		const ctx = c.get('ctx');
		const rows = await ctx.repos.images.listPending(param(c, 'communityId'));
		return c.json(
			rows.map((i) => ({ ...serializeImage(ctx, i), createdAt: i.createdAt, place: i.place })),
		);
	})
	.post('/:id/status', validate('json', imageModerationSchema), async (c) => {
		const img = await inCommunity(c, c.req.param('id'), param(c, 'communityId'));
		return c.json(await c.get('ctx').repos.images.setStatus(img.id, c.req.valid('json').status));
	})
	.post(
		'/reorder',
		validate(
			'json',
			z.object({ placeId: z.string().uuid(), orderedIds: z.array(z.string().uuid()).max(50) }),
		),
		async (c) => {
			const { placeId, orderedIds } = c.req.valid('json');
			// Scope check: the place must belong to the community in the URL (the repo then restricts each id to the place).
			const place = await c.get('ctx').repos.places.findById(placeId);
			if (!place || place.communityId !== param(c, 'communityId'))
				throw new HTTPException(404, { message: 'Place not found' });
			await c.get('ctx').repos.images.reorder(placeId, orderedIds);
			return c.json({ ok: true });
		},
	)
	.delete('/:id', async (c) => {
		const img = await inCommunity(c, c.req.param('id'), param(c, 'communityId'));
		await deleteImage(c.get('ctx'), img.id);
		return c.body(null, 204);
	});
