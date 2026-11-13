import type { Ctx } from '@tercero/core';
import { hideMemberOnly, parseAmenities, parseHours, type WeeklyHours } from '@tercero/shared';

type ImageRow = { id: string; storageKey: string; alt: string; width: number; height: number };

export function serializeImage(ctx: Ctx, img: ImageRow) {
	return {
		id: img.id,
		url: ctx.storage.publicUrl(img.storageKey),
		alt: img.alt,
		width: img.width,
		height: img.height,
	};
}

/**
 * Replaces storage keys with public URLs (the client never sees keys) and types the amenities and hours JSON.
 * Members-only amenities (such as the Wi-Fi password) leave out of the answer unless `signedIn` is true.
 * Drops `createdById`: who added a place is credited only through the activity feed (which honors publicCredit).
 */
export function serializePlace<
	T extends {
		images: ImageRow[];
		tags: { tag: { slug: string; name: string } }[];
		attributes: unknown;
		hours: unknown;
		createdById?: string | null;
	},
>(ctx: Ctx, place: T, signedIn: boolean) {
	const { images, tags, attributes, hours, createdById: _creator, ...rest } = place;
	return {
		...rest,
		attributes: signedIn ? parseAmenities(attributes) : hideMemberOnly(parseAmenities(attributes)),
		hours: parseHours(hours) as WeeklyHours | null,
		// With storage off there are no image URLs to give out.
		images: ctx.storage.name === 'none' ? [] : images.map((i) => serializeImage(ctx, i)),
		tags: tags.map((t) => t.tag),
	};
}
