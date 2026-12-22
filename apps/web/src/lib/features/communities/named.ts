import type { Community } from '$lib/api/types.ts';

/** The cities whose name contains what was typed. */
export function citiesNamed(cities: Community[], typed: string) {
	const text = typed.trim().toLowerCase();
	return cities.filter((c) => c.name.toLowerCase().includes(text));
}
