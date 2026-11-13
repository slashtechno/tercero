import { imageLimits } from '@tercero/shared';
import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';
import { notify } from '../notifications/service.ts';
import { assertNotMerged } from '../places/service.ts';
import { assertMove } from '../transitions.ts';

/** Most photos a member may have waiting for review at once (cheap abuse limit; no in-memory rate limiter). */
export const MAX_PENDING_IMAGES = 10;

/** File signatures; `null` bytes are wildcards (WebP = "RIFF" <size> "WEBP"). */
const MAGIC: Array<{ type: (typeof imageLimits.acceptedTypes)[number]; bytes: (number | null)[] }> =
	[
		{ type: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
		{ type: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47] },
		{
			type: 'image/webp',
			bytes: [0x52, 0x49, 0x46, 0x46, null, null, null, null, 0x57, 0x45, 0x42, 0x50],
		},
	];

export function sniffImageType(body: Uint8Array) {
	return MAGIC.find((m) => m.bytes.every((b, i) => b === null || body[i] === b))?.type ?? null;
}

const isEdge = (n: number) => Number.isInteger(n) && n > 0 && n <= imageLimits.maxEdgePx;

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
	if (ctx.storage.name === 'none')
		throw new DomainError('UNAVAILABLE', 'Photo uploads are turned off right now.');
	const place = await ctx.repos.places.findById(args.placeId);
	if (!place) throw new DomainError('NOT_FOUND', 'Place not found');
	assertNotMerged(place);
	if (place.status === 'ARCHIVED') throw new DomainError('CONFLICT', 'This place is archived');
	if (args.body.byteLength > imageLimits.maxBytes)
		throw new DomainError('INVALID', 'Image too large');
	const contentType = sniffImageType(args.body);
	if (!contentType) throw new DomainError('INVALID', 'Unsupported image type');
	if (!isEdge(args.width) || !isEdge(args.height))
		throw new DomainError(
			'INVALID',
			`Width and height must be whole pixels up to ${imageLimits.maxEdgePx}`,
		);
	if ((await ctx.repos.images.countForPlace(args.placeId)) >= imageLimits.maxPerPlace)
		throw new DomainError('CONFLICT', 'This place has the maximum number of images');
	if (
		!args.autoApprove &&
		(await ctx.repos.images.countPendingByUploader(args.uploadedById)) >= MAX_PENDING_IMAGES
	)
		throw new DomainError(
			'RATE_LIMITED',
			`You have ${MAX_PENDING_IMAGES} photos waiting for review. Please try again once some are reviewed.`,
		);

	const ext = contentType.split('/')[1];
	const key = `places/${args.placeId}/${crypto.randomUUID()}.${ext}`;
	// Record first, file second: a stored file always has a record, so an upload can never leave an orphan file.
	// A crash in between leaves a record without a file, which Admin → Maintenance lists.
	const image = await ctx.repos.images.create({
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
	try {
		await ctx.storage.put(key, args.body, contentType);
	} catch (err) {
		await ctx.repos.images.delete(image.id).catch(() => {});
		console.error('photo storage put failed', err);
		throw new DomainError('UNAVAILABLE', 'Photo storage is not available. Try again later.');
	}
	return image;
}

export async function deleteImage(ctx: Ctx, imageId: string) {
	const img = await ctx.repos.images.findById(imageId);
	if (!img) throw new DomainError('NOT_FOUND', 'Image not found');
	// Record first: if storage is down the photo still leaves the app. A file left behind shows up in
	// Admin → Maintenance, which deletes it.
	await ctx.repos.images.delete(imageId);
	await ctx.storage.delete(img.storageKey).catch((err) => {
		console.error('photo storage delete failed; the file stays until Maintenance removes it', err);
	});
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
	assertMove('image', img.status, status, 'photo');
	const updated = await ctx.repos.images.setStatus(imageId, status);
	if (img.uploadedById && img.uploadedById !== moderatorId) {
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
