import { plainText, type Weekday, type WeeklyHours, weekdays } from '@tercero/shared';
import type { DayOfWeek, LocalBusiness, WithContext } from 'schema-dts';

const dayNames: Record<Weekday, DayOfWeek> = {
	mon: 'https://schema.org/Monday',
	tue: 'https://schema.org/Tuesday',
	wed: 'https://schema.org/Wednesday',
	thu: 'https://schema.org/Thursday',
	fri: 'https://schema.org/Friday',
	sat: 'https://schema.org/Saturday',
	sun: 'https://schema.org/Sunday',
};

type PlaceInput = {
	name: string;
	description: string;
	address: string;
	lat: number;
	lng: number;
	website: string;
	phone: string;
	hours: WeeklyHours | null;
	images: { url: string }[];
};

/** schema.org markup for one place. Fields we do not know are left out, never sent empty. */
export function placeJsonLd(place: PlaceInput, url: string) {
	return {
		'@context': 'https://schema.org',
		'@type': 'LocalBusiness',
		'@id': url,
		url,
		name: place.name,
		...(place.description && { description: plainText(place.description) }),
		...(place.address && { address: place.address }),
		geo: { '@type': 'GeoCoordinates', latitude: place.lat, longitude: place.lng },
		...(place.website && { sameAs: place.website }),
		...(place.phone && { telephone: place.phone }),
		...(place.images.length && { image: place.images.map((i) => i.url) }),
		...(place.hours && { openingHoursSpecification: openingHours(place.hours) }),
	} satisfies WithContext<LocalBusiness>;
}

/** The weekly hours only. Dated exceptions (holidays) change too often to keep in search results. */
function openingHours(hours: WeeklyHours) {
	return weekdays.flatMap((d) =>
		hours[d].map((i) => ({
			'@type': 'OpeningHoursSpecification' as const,
			dayOfWeek: dayNames[d],
			opens: i.open,
			closes: i.close,
		})),
	);
}
