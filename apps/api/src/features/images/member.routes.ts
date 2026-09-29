import { deleteImage, uploadPlaceImage } from '@tercero/core';
import { imageLimits, placeIdParam } from '@tercero/shared';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';
import { assertCanRemovePending } from '../../middleware/authz.ts';
import { serializeImage } from '../places/serialize.ts';

/** Mounted at /me/images. Multipart: file, width, height, alt. */
export const imagesMember = new Hono<AuthedEnv>()
	.post(
		'/places/:placeId',
		validate('param', placeIdParam),
		bodyLimit({ maxSize: imageLimits.maxBytes + 64 * 1024 }),
		async (c) => {
			const ctx = c.get('ctx');
			const principal = c.get('principal');
			const form = await c.req.parseBody();
			const file = form.file;
			if (!(file instanceof File)) throw new HTTPException(400, { message: 'file is required' });
			const width = Number(form.width);
			const height = Number(form.height);
			if (!Number.isFinite(width) || !Number.isFinite(height))
				throw new HTTPException(400, { message: 'width/height required' });
			const image = await uploadPlaceImage(ctx, {
				placeId: c.req.valid('param').placeId,
				body: new Uint8Array(await file.arrayBuffer()),
				width,
				height,
				alt: typeof form.alt === 'string' ? form.alt.slice(0, 200) : '',
				uploadedById: principal.userId,
				autoApprove: false,
			});
			return c.json({ ...serializeImage(ctx, image), status: image.status }, 201);
		},
	)
	.delete('/:id', async (c) => {
		const ctx = c.get('ctx');
		const img = await ctx.repos.images.findById(c.req.param('id'));
		if (!img) throw new HTTPException(404, { message: 'Image not found' });
		assertCanRemovePending(c.get('principal'), {
			ownerId: img.uploadedById,
			isPending: img.status === 'PENDING',
		});
		await deleteImage(ctx, img.id);
		return c.body(null, 204);
	});
