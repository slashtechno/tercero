import { type Bounds, boundingBox, type LatLng, middleOf } from '@tercero/shared';
import type { Viewport } from '$lib/map';

/** The middle of what a map shows. */
export const centreOf = (v: Viewport | Bounds): LatLng => ('zoom' in v ? v : middleOf(v));

/** What the map shows for a city: its places, or its middle when it has none (or they are not loaded). */
export function areaOf(city: LatLng & { radiusKm: number }, places: LatLng[] = []): Bounds {
	if (!places.length) return boundingBox(city, Math.min(city.radiusKm, 5));
	const [lats, lngs] = [places.map((p) => p.lat), places.map((p) => p.lng)];
	return {
		south: Math.min(...lats),
		west: Math.min(...lngs),
		north: Math.max(...lats),
		east: Math.max(...lngs),
	};
}
