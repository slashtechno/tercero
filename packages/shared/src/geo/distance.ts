import type { LatLng } from '../schemas/common.ts';

const EARTH_RADIUS_KM = 6371;

/** Great-circle distance in km (haversine). Good enough for city-scale sorting and dedupe. */
export function distanceKm(a: LatLng, b: LatLng): number {
	const toRad = (d: number) => (d * Math.PI) / 180;
	const dLat = toRad(b.lat - a.lat);
	const dLng = toRad(b.lng - a.lng);
	const h =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
	return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** Bounding box for a radius search; used as a cheap SQL pre-filter before exact distance. */
export function boundingBox(center: LatLng, radiusKm: number) {
	const dLat = radiusKm / 111;
	const dLng = radiusKm / (111 * Math.max(Math.cos((center.lat * Math.PI) / 180), 0.01));
	return {
		minLat: center.lat - dLat,
		maxLat: center.lat + dLat,
		minLng: center.lng - dLng,
		maxLng: center.lng + dLng,
	};
}

export function parseLatLng(s: string): LatLng | null {
	const [lat, lng] = s.split(',').map(Number);
	if (lat === undefined || lng === undefined || Number.isNaN(lat) || Number.isNaN(lng)) return null;
	return { lat, lng };
}

/**
 * The community whose circle contains `point`, closest center first; otherwise the closest one overall
 * (with `inside: false`). Null when there are no communities.
 */
export function nearestCommunity<T extends LatLng & { radiusKm: number }>(
	communities: T[],
	point: LatLng,
) {
	let best: { community: T; distanceKm: number; inside: boolean } | null = null;
	for (const c of communities) {
		const d = distanceKm(point, c);
		const inside = d <= c.radiusKm;
		if (!best || (inside && !best.inside) || (inside === best.inside && d < best.distanceKm))
			best = { community: c, distanceKm: d, inside };
	}
	return best;
}
