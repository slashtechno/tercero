import { DomainError, deleteImage, uploadPlaceImage } from '@tercero/core';
import { idParam, placeIdParam } from '@tercero/shared';
import { Hono } from 'hono';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';
import { assertCanRemovePending } from '../../middleware/authz.ts';
import { serializeImage } from '../places/serialize.ts';

/** Mounted at /me/images. Multipart: file, width, height, alt. Size is capped by the global bodyLimit. */
export const imagesMember = new Hono<AuthedEnv>()
	.post('/places/:placeId', validate('param', placeIdParam), async (c) => {
		const ctx = c.get('ctx');
		const principal = c.get('principal');
		const form = await c.req.parseBody();
		const file = form.file;
		if (!(file instanceof File)) throw new DomainError('INVALID', 'file is required');
		const image = await uploadPlaceImage(ctx, {
			placeId: c.req.valid('param').placeId,
			body: new Uint8Array(await file.arrayBuffer()),
			// Checked in core (positive whole pixels within limits); missing values become NaN and fail there.
			width: Number(form.width),
			height: Number(form.height),
			alt: typeof form.alt === 'string' ? form.alt.slice(0, 200) : '',
			uploadedById: principal.userId,
			autoApprove: false,
		});
		return c.json({ ...serializeImage(ctx, image), status: image.status }, 201);
	})
	.delete('/:id', validate('param', idParam), async (c) => {
		const ctx = c.get('ctx');
		const img = await ctx.repos.images.findById(c.req.valid('param').id);
		if (!img) throw new DomainError('NOT_FOUND', 'Image not found');
		assertCanRemovePending(c.get('principal'), {
			ownerId: img.uploadedById,
			isPending: img.status === 'PENDING',
		});
		await deleteImage(ctx, img.id);
		return c.body(null, 204);
	});
