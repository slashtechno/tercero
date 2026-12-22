/**
 * Reads "40.7128, -74.0060" (comma, space or both) as a point. Returns null unless both numbers are in range,
 * so ordinary text such as a city name is left for the address search.
 */
export function parseLatLng(text: string): { lat: number; lng: number } | null {
	const match = text.trim().match(/^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/);
	if (!match) return null;
	const lat = Number(match[1]);
	const lng = Number(match[2]);
	return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

/** A box on the map. */
export type Bounds = { south: number; west: number; north: number; east: number };

export const middleOf = (b: Bounds) => ({
	lat: (b.south + b.north) / 2,
	lng: (b.west + b.east) / 2,
});

const clamp = (n: number, max: number) => Math.max(-max, Math.min(max, n));

/** Bounds as `south,west,north,east`, for a URL. A map panned past the edge of the world is cut off there. */
export const boundsText = (b: Bounds): string =>
	[clamp(b.south, 90), clamp(b.west, 180), clamp(b.north, 90), clamp(b.east, 180)]
		.map((n) => n.toFixed(5))
		.join(',');

/** Reads `boundsText`. Null when it is not four numbers on Earth, in that order. */
export function parseBounds(text: string): Bounds | null {
	const parts = text.split(',').map((p) => (p.trim() === '' ? Number.NaN : Number(p)));
	const [south, west, north, east] = parts;
	if (parts.length !== 4 || south === undefined || west === undefined) return null;
	if (north === undefined || east === undefined || !parts.every(Number.isFinite)) return null;
	const onEarth = south >= -90 && north <= 90 && west >= -180 && east <= 180;
	return onEarth && south <= north && west <= east ? { south, west, north, east } : null;
}
