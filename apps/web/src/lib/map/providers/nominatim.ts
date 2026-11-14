// Nominatim (OpenStreetMap) implementation of the address-search seam. Only this file knows its URL shape.
import * as pub from '$env/static/public';
import type { Geocoder } from '../geocode.ts';

// Optional variable, read through a namespace import so a missing one is `undefined`, not a build error.
const base =
	(pub as Record<string, string | undefined>).PUBLIC_GEOCODER_URL ||
	'https://nominatim.openstreetmap.org';

export const nominatim: Geocoder = async (query) => {
	const url = `${base.replace(/\/$/, '')}/search?format=jsonv2&limit=5&q=${encodeURIComponent(query)}`;
	const res = await fetch(url);
	if (!res.ok) throw new Error('Address search is not available right now');
	const rows = (await res.json()) as { display_name: string; lat: string; lon: string }[];
	return rows.map((r) => ({ label: r.display_name, lat: Number(r.lat), lng: Number(r.lon) }));
};
