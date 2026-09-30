import { type PlaceDetails, parseAmenities, parseHours } from '@tercero/shared';

type PlaceLike = {
	name: string;
	description: string;
	address: string;
	website: string;
	phone: string;
	lat: number;
	lng: number;
	attributes: unknown;
	hours: unknown;
	category: { slug: string };
	tags: { slug: string }[];
};

/**
 * A place from the API in the shape the form and the diff view use (placeDetailsSchema).
 * Amenities are parsed so key order matches what the form submits; raw jsonb order would always read as "changed".
 */
export function toDetails(p: PlaceLike): PlaceDetails {
	return {
		name: p.name,
		categorySlug: p.category.slug,
		description: p.description,
		address: p.address,
		website: p.website,
		phone: p.phone,
		location: { lat: p.lat, lng: p.lng },
		attributes: parseAmenities(p.attributes),
		hours: parseHours(p.hours),
		tagSlugs: p.tags.map((t) => t.slug),
	};
}
