// Nominatim (OpenStreetMap) implementation of the address-search seam. Only this file knows its URL shape.
import { optionalPublic } from '$lib/optional-public.ts';
import type { GeocodeResult, Geocoder } from '../geocode.ts';

const base = optionalPublic('PUBLIC_GEOCODER_URL') ?? 'https://nominatim.openstreetmap.org';

type Address = Partial<
	Record<'house_number' | 'road' | 'city' | 'town' | 'village' | 'hamlet' | 'suburb', string>
>;
type Row = {
	name?: string;
	category?: string;
	display_name: string;
	lat: string;
	lon: string;
	address?: Address;
};

/** Kinds of match whose name is a street, a house or an area, not a place to visit. */
const unnamed = ['highway', 'place', 'boundary'];

async function get<T>(path: string, query: Record<string, string>): Promise<T> {
	const params = new URLSearchParams({ format: 'jsonv2', addressdetails: '1', ...query });
	const res = await fetch(`${base.replace(/\/$/, '')}/${path}?${params}`);
	if (!res.ok) throw new Error('Address search is not available right now');
	return res.json();
}

/** Street and town, or null when the match is not on a street (a whole city, open land). */
export function shortAddress(a: Address | undefined): string | null {
	if (!a?.road) return null;
	const street = [a.house_number, a.road].filter(Boolean).join(' ');
	const town = a.city ?? a.town ?? a.village ?? a.hamlet ?? a.suburb;
	return [street, town].filter(Boolean).join(', ');
}

const toResult = (r: Row): GeocodeResult => ({
	name: unnamed.includes(r.category ?? '') ? '' : (r.name ?? ''),
	label: r.display_name,
	address: shortAddress(r.address) ?? '',
	lat: Number(r.lat),
	lng: Number(r.lon),
});
const find = (q: string, more = {}) => get<Row[]>('search', { q, limit: '5', ...more });

export const nominatim: Geocoder = {
	async search(q, near) {
		// About 50 km around. Look there first: many places share a name, and the one meant is usually close.
		const box = near && [near.lng - 0.5, near.lat - 0.5, near.lng + 0.5, near.lat + 0.5].join(',');
		const local = box ? await find(q, { viewbox: box, bounded: '1' }) : [];
		const rows = local.length ? local : await find(q);
		return rows.map(toResult);
	},
	async searchCity(q) {
		return (await find(q, { featureType: 'city' })).map(toResult);
	},
	async addressAt({ lat, lng }) {
		// A point with nothing near it answers 200 with an `error` and no `address`.
		const row = await get<Partial<Row>>('reverse', { lat: String(lat), lon: String(lng) });
		return shortAddress(row.address);
	},
};
