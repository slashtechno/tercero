import type * as Leaflet from 'leaflet';

/** Leaflet touches `window` at import time, so it is loaded lazily and only in the browser. */
export async function loadLeaflet(): Promise<typeof Leaflet> {
	const L = await import('leaflet');
	await import('leaflet/dist/leaflet.css');
	return L.default ?? L;
}

export const tileLayer = {
	url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
	attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
};
