import { type Bounds, boundingBox, distanceKm, type LatLng, middleOf } from '@tercero/shared';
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

/** Farther than this is not "near": about an hour by car. */
const NEAR_KM = 80;

/**
 * What the map shows for a person: them and the closest place, with any others up to twice as far. So the map is never
 * empty while something is within reach. When nothing is, it shows only where they are.
 */
export function areaAround(person: LatLng, places: LatLng[]): Viewport | Bounds {
	const nearest = Math.min(...places.map((p) => distanceKm(person, p)));
	if (nearest > NEAR_KM) return { ...person, zoom: 12 };
	const reach = Math.max(nearest * 2, 1);
	const close = places.filter((p) => distanceKm(person, p) <= reach);
	return areaOf({ ...person, radiusKm: reach }, [person, ...close]);
}
