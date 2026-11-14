import {
	type PlaceDetails,
	type PlaceTextField,
	parseAmenities,
	parseHours,
	placeTextFields,
} from '@tercero/shared';

type PlaceWithRelations = Pick<PlaceDetails, PlaceTextField> & {
	lat: number;
	lng: number;
	attributes: unknown;
	hours: unknown;
	category: { slug: string };
	tags: { tag: { slug: string } }[];
};

/** A stored place in the same shape members submit (placeDetailsSchema). Used for diffs and history. */
export function toDetails(p: PlaceWithRelations): PlaceDetails {
	return {
		...(Object.fromEntries(placeTextFields.map((k) => [k, p[k]])) as Pick<
			PlaceDetails,
			PlaceTextField
		>),
		categorySlug: p.category.slug,
		location: { lat: p.lat, lng: p.lng },
		attributes: parseAmenities(p.attributes),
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
