import { categoryOf } from '../registries/categories.ts';
import { parseFacts } from '../registries/facts.ts';
import { parseHours } from '../time/hours.ts';
import { type PlaceDetails, type PlaceTextField, placeTextFields } from './place.ts';

type StoredPlace = Pick<PlaceDetails, PlaceTextField> & {
	lat: number;
	lng: number;
	attributes: unknown;
	hours: unknown;
	categorySlug: string;
};

/**
 * A stored place in the shape the form sends (placeDetailsSchema), for the form, diffs, history and AI apps. Facts are parsed
 * so their order matches what the form sends; the order in the database would always read as a change.
 */
export function toDetails(p: StoredPlace): PlaceDetails {
	return {
		...(Object.fromEntries(placeTextFields.map((k) => [k, p[k]])) as Pick<
			PlaceDetails,
			PlaceTextField
		>),
		categorySlug: categoryOf(p.categorySlug).slug,
		location: { lat: p.lat, lng: p.lng },
		attributes: parseFacts(p.attributes),
		hours: parseHours(p.hours),
	};
}
