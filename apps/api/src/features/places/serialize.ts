import type { Ctx } from '@tercero/core';
import { imageUrl } from '@tercero/core';
import { parseHours, type WeeklyHours } from '@tercero/shared';

type ImageRow = { id: string; storageKey: string; alt: string; width: number; height: number };

export function serializeImage(ctx: Ctx, img: ImageRow) {
	return {
		id: img.id,
		url: imageUrl(ctx, img.storageKey),
		alt: img.alt,
		width: img.width,
		height: img.height,
	};
}

/** Replaces storage keys with public URLs (the client never sees keys) and types the hours JSON. */
export function serializePlace<
	T extends {
		images: ImageRow[];
		tags: { tag: { slug: string; name: string } }[];
		hours: unknown;
	},
>(ctx: Ctx, place: T) {
	const { images, tags, hours, ...rest } = place;
	return {
		...rest,
		hours: parseHours(hours) as WeeklyHours | null,
		images: images.map((i) => serializeImage(ctx, i)),
		tags: tags.map((t) => t.tag),
	};
}
