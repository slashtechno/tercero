import type { PlaceDetails } from '@tercero/shared';
import { amenitiesSchema, parseHours } from '@tercero/shared';

type PlaceWithRelations = {
	name: string;
	description: string;
	address: string;
	lat: number;
	lng: number;
	website: string;
	phone: string;
	attributes: unknown;
	hours: unknown;
	category: { slug: string };
	tags: { tag: { slug: string } }[];
};

/** A stored place in the same shape members submit (placeDetailsSchema). Used for diffs and history. */
export function toDetails(p: PlaceWithRelations): PlaceDetails {
	return {
		name: p.name,
		categorySlug: p.category.slug,
		description: p.description,
		address: p.address,
		location: { lat: p.lat, lng: p.lng },
		website: p.website,
		phone: p.phone,
		attributes: amenitiesSchema.parse(p.attributes ?? {}),
		hours: parseHours(p.hours),
		tagSlugs: p.tags.map((t) => t.tag.slug),
	};
}

/** Keys of `patch` whose value differs from `current` (JSON comparison is fine for these small values). */
export function changedKeys(current: PlaceDetails, patch: Partial<PlaceDetails>) {
	return (Object.keys(patch) as (keyof PlaceDetails)[]).filter(
		(k) => patch[k] !== undefined && JSON.stringify(patch[k]) !== JSON.stringify(current[k]),
	);
}
