import type { LatLng } from '../schemas/common.ts';

const names = [
	'north',
	'north-east',
	'east',
	'south-east',
	'south',
	'south-west',
	'west',
	'north-west',
] as const;

/** The direction from one point to another, in words. Good enough for distances within a city. */
export function compassDirection(from: LatLng, to: LatLng): (typeof names)[number] {
	const north = to.lat - from.lat;
	const east = (to.lng - from.lng) * Math.cos((from.lat * Math.PI) / 180);
	const eighths = Math.round(Math.atan2(east, north) / (Math.PI / 4));
	return names[(eighths + 8) % 8] as (typeof names)[number];
}
