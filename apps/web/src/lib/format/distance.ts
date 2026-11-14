import { type DistanceUnits, formatDistance } from '@tercero/shared';
import { prefs } from '$lib/preferences.svelte.ts';

/** A distance from the API (always km) in the person's own units, e.g. "350 m" or "1.2 mi". */
export const distanceText = (km: number, units: DistanceUnits = prefs.units) =>
	formatDistance(km, units);

/** The note shown when the nearest community does not contain the person. */
export const closestText = (name: string, km: number) =>
	`Closest is ${name}, ${distanceText(km)} away`;
