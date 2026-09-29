import { imageLimits } from '@tercero/shared';
import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';
import { notify } from '../notifications/service.ts';

const MAGIC: Array<{ type: (typeof imageLimits.acceptedTypes)[number]; bytes: number[] }> = [
	{ type: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
	{ type: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47] },
	{ type: 'image/webp', bytes: [0x52, 0x49, 0x46, 0x46] },
];

function sniffType(body: Uint8Array) {
	return MAGIC.find((m) => m.bytes.every((b, i) => body[i] === b))?.type ?? null;
}

/** Client sends dimensions it measured after resizing; we trust them only within limits. */
export async function uploadPlaceImage(
	ctx: Ctx,
	args: {
		placeId: string;
		body: Uint8Array;
		width: number;
		height: number;
		alt: string;
		uploadedById: string;
		autoApprove: boolean;
	},
) {
	const place = await ctx.repos.places.findById(args.placeId);
	if (!place) throw new DomainError('NOT_FOUND', 'Place not found');
	if (args.body.byteLength > imageLimits.maxBytes)
		throw new DomainError('INVALID', 'Image too large');
	const contentType = sniffType(args.body);
	if (!contentType) throw new DomainError('INVALID', 'Unsupported image type');
	if (args.width > imageLimits.maxEdgePx || args.height > imageLimits.maxEdgePx)
		throw new DomainError('INVALID', 'Image dimensions too large');
	if ((await ctx.repos.images.countForPlace(args.placeId)) >= imageLimits.maxPerPlace)
		throw new DomainError('CONFLICT', 'This place has the maximum number of images');

	const ext = contentType.split('/')[1];
	const key = `places/${args.placeId}/${crypto.randomUUID()}.${ext}`;
	await ctx.storage.put(key, args.body, contentType);
	return ctx.repos.images.create({
		placeId: args.placeId,
		storageKey: key,
		contentType,
		width: args.width,
		height: args.height,
		bytes: args.body.byteLength,
		alt: args.alt,
		uploadedById: args.uploadedById,
		status: args.autoApprove ? 'APPROVED' : 'PENDING',
	});
}

export async function deleteImage(ctx: Ctx, imageId: string) {
	const img = await ctx.repos.images.findById(imageId);
	if (!img) throw new DomainError('NOT_FOUND', 'Image not found');
	await ctx.storage.delete(img.storageKey);
	await ctx.repos.images.delete(imageId);
}

/** Staff decision on a pending photo; tells the uploader. */
export async function moderateImage(
	ctx: Ctx,
	imageId: string,
	status: 'APPROVED' | 'REJECTED',
	moderatorId: string,
) {
	const img = await ctx.repos.images.findById(imageId);
	if (!img) throw new DomainError('NOT_FOUND', 'Image not found');
	const updated = await ctx.repos.images.setStatus(imageId, status);
	if (img.uploadedById && img.uploadedById !== moderatorId && img.status !== status) {
		const place = await ctx.repos.places.findById(img.placeId);
		if (place)
			await notify(ctx, img.uploadedById, {
				kind: 'image_reviewed',
				payload: {
					imageId,
					decision: status,
					communitySlug: place.community.slug,
					placeSlug: place.slug,
					placeName: place.name,
				},
			});
	}
	return updated;
}

export function imageUrl(ctx: Ctx, storageKey: string) {
	return ctx.storage.publicUrl(storageKey);
}
