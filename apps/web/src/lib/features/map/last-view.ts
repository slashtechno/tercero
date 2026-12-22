import { brand } from '@tercero/shared/brand';
import type { Bounds, Viewport } from '$lib/map';

const KEY = `${brand.slug}:map-view`;

/**
 * Where the map opens: where this browser last looked. To open the map on a position, set this and go to /map. It stays on
 * the device, so a person's position is never in an address. For a city, link to /map?city=slug. For the person's own position, go to /map?near=me.
 */
export const lastView = {
	get(): Viewport | Bounds | null {
		try {
			const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
			const complete = (...keys: string[]) => keys.every((k) => Number.isFinite(v?.[k]));
			const usable = complete('lat', 'lng', 'zoom') || complete('south', 'west', 'north', 'east');
			return usable ? v : null;
		} catch {
			return null; // storage is off, or on the server
		}
	},
	set(v: Viewport | Bounds) {
		try {
			localStorage.setItem(KEY, JSON.stringify(v));
		} catch {
			// Storage is off: the map opens on the city instead.
		}
	},
};
