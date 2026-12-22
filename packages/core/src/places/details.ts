import {
	type PlaceDetails,
	type PlacePatch,
	type PlaceTextField,
	parseFacts,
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
		attributes: parseFacts(p.attributes),
		hours: parseHours(p.hours),
		tagSlugs: p.tags.map((t) => t.tag.slug),
	};
}

/** The old values of exactly the fields and facts that `patch` changes, for history. */
export function valuesBefore(current: PlaceDetails, patch: PlacePatch): Record<string, unknown> {
	const { attributes, ...fields } = patch;
	const before: Record<string, unknown> = {};
	for (const key of Object.keys(fields) as (keyof typeof fields)[]) before[key] = current[key];
	if (attributes)
		before.attributes = Object.fromEntries(
			Object.keys(attributes).map((key) => [key, current.attributes[key] ?? null]),
		);
	return before;
}
