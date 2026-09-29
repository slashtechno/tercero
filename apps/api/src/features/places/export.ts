import {
	amenities,
	formatIntervals,
	parseHours,
	toCsv,
	weekdayLabels,
	weekdays,
} from '@tercero/shared';

type Row = {
	id: string;
	slug: string;
	name: string;
	status: string;
	address: string;
	lat: number;
	lng: number;
	website: string;
	phone: string;
	description: string;
	attributes: unknown;
	hours: unknown;
	verifiedAt: Date | null;
	createdAt: Date;
	category: { slug: string };
	tags: { tag: { slug: string } }[];
};

function hoursText(raw: unknown) {
	const h = parseHours(raw);
	return h ? weekdays.map((d) => `${weekdayLabels[d]} ${formatIntervals(h[d])}`).join('; ') : '';
}

/** Staff CSV export: catalog data only (no user data), one column per amenity from the registry. */
export function placesCsv(rows: Row[]) {
	const attr = (r: Row, key: string) => (r.attributes as Record<string, unknown> | null)?.[key];
	return toCsv(rows, [
		{ header: 'id', value: (r) => r.id },
		{ header: 'slug', value: (r) => r.slug },
		{ header: 'name', value: (r) => r.name },
		{ header: 'category', value: (r) => r.category.slug },
		{ header: 'status', value: (r) => r.status },
		{ header: 'address', value: (r) => r.address },
		{ header: 'lat', value: (r) => r.lat },
		{ header: 'lng', value: (r) => r.lng },
		{ header: 'website', value: (r) => r.website },
		{ header: 'phone', value: (r) => r.phone },
		{ header: 'tags', value: (r) => r.tags.map((t) => t.tag.slug).join(' ') },
		{ header: 'hours', value: (r) => hoursText(r.hours) },
		...amenities.map((a) => ({ header: a.key, value: (r: Row) => attr(r, a.key) })),
		{ header: 'verified_at', value: (r) => r.verifiedAt?.toISOString() ?? '' },
		{ header: 'created_at', value: (r) => r.createdAt.toISOString() },
		{ header: 'description', value: (r) => r.description },
	]);
}
