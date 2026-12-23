import {
	type Bounds,
	boundingBox,
	communityAt,
	distanceKm,
	type LatLng,
	nearestCommunity,
} from '@tercero/shared';
import type { MapSight } from '$lib/map';

type Area = LatLng & { radiusKm: number };

/** What the map shows for a city: its places, or its middle when it has none, and the person when they are in the city. */
export function areaOf(city: Area, places: LatLng[], you: LatLng | null): Bounds {
	if (!places.length) return boundingBox(city, Math.min(city.radiusKm, 5));
	const shown = you && distanceKm(city, you) <= city.radiusKm ? [...places, you] : places;
	const [lats, lngs] = [shown.map((p) => p.lat), shown.map((p) => p.lng)];
	return {
		south: Math.min(...lats),
		west: Math.min(...lngs),
		north: Math.max(...lats),
		east: Math.max(...lngs),
	};
}

/**
 * The city that someone looks at after moving the map: the one in the middle. When the middle is in no city, it stays the
 * `open` one while that is on screen, and then becomes the closest one that is. With none on screen, nothing changes.
 */
export function cityInSight<T extends Area>(cities: T[], open: T, sight: MapSight): T {
	const { south, north, west, east } = sight.bounds;
	const onScreen = (c: LatLng) =>
		c.lat >= south && c.lat <= north && c.lng >= west && c.lng <= east;
	const middle = communityAt(cities, sight);
	if (middle) return middle;
	if (onScreen(open)) return open;
	return nearestCommunity(cities.filter(onScreen), sight)?.community ?? open;
}
