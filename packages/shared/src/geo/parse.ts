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
