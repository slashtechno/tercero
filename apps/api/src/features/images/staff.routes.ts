import { deleteImage, moderateImage } from '@tercero/core';
import { idSchema, imageModerationSchema, paginationSchema } from '@tercero/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';
import { serializeImage } from '../places/serialize.ts';

/** Mounted at /staff/images */
export const imagesStaff = new Hono<AuthedEnv>()
	.get(
		'/pending',
		validate('query', paginationSchema.extend({ communityId: idSchema.optional() })),
		async (c) => {
			const ctx = c.get('ctx');
			const page = await ctx.repos.images.listPending(c.req.valid('query'));
			return c.json({
				items: page.items.map((i) => ({
					...serializeImage(ctx, i),
					createdAt: i.createdAt,
					place: i.place,
				})),
				nextCursor: page.nextCursor,
			});
		},
	)
	.post('/:id/status', validate('json', imageModerationSchema), async (c) => {
		const status = c.req.valid('json').status;
		return c.json(
			await moderateImage(c.get('ctx'), c.req.param('id'), status, c.get('principal').userId),
		);
	})
	.post(
		'/reorder',
		validate('json', z.object({ placeId: idSchema, orderedIds: z.array(idSchema).max(50) })),
		async (c) => {
			const { placeId, orderedIds } = c.req.valid('json');
			// The repo restricts each id to `placeId`, so ids from another place fail instead of moving.
			await c.get('ctx').repos.images.reorder(placeId, orderedIds);
			return c.json({ ok: true });
		},
	)
	.delete('/:id', async (c) => {
		await deleteImage(c.get('ctx'), c.req.param('id'));
		return c.body(null, 204);
	});
