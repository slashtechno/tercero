import { brand } from '@tercero/shared/brand';
import type { Viewport } from '$lib/map';

const KEY = `${brand.slug}:map-view`;

/** Where this browser last looked on the map, so it opens there again. Stays on the device. */
export const lastView = {
	get(): Viewport | null {
		try {
			const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
			return [v?.lat, v?.lng, v?.zoom].every(Number.isFinite) ? v : null;
		} catch {
			return null; // storage is off, or on the server
		}
	},
	set(v: Viewport) {
		try {
			localStorage.setItem(KEY, JSON.stringify(v));
		} catch {
			// Storage is off: the map opens on the city instead.
		}
	},
};
