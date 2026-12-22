import { type Bounds, boundingBox, distanceKm, type LatLng } from '@tercero/shared';

/** What the map shows for a city: its places, or its middle when it has none, and the person when they are in the city. */
export function areaOf(
	city: LatLng & { radiusKm: number },
	places: LatLng[],
	you: LatLng | null,
): Bounds {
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
