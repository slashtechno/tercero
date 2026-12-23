import { expect, it } from 'vitest';
import { cityInSight } from './area.ts';

const city = (name: string, lng: number) => ({ name, lat: 0, lng, radiusKm: 20 });
const [west, east, far] = [city('west', 0), city('east', 2), city('far', 3)];
/** The map with this middle, showing this many degrees to each side. */
const at = (lng: number, reach: number) => ({
	lat: 0,
	lng,
	zoom: 8,
	bounds: { south: -reach, north: reach, west: lng - reach, east: lng + reach },
});

it('opens the city in the middle, else keeps the open one until it leaves the screen', () => {
	const seen = (lng: number, reach: number) => cityInSight([west, east, far], west, at(lng, reach));
	expect(seen(2, 3)).toBe(east);
	expect(seen(1, 1.5)).toBe(west);
	expect(seen(1.5, 1.6)).toBe(west);
	expect(seen(1.7, 1.5)).toBe(east);
	// Empty country: nothing to change to.
	expect(seen(1, 0.5)).toBe(west);
});
