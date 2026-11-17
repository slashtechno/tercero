import { describe, expect, it } from 'vitest';
import { amenities } from './amenities.ts';
import { categorySeeds } from './categories.ts';
import { iconNames } from './icons.ts';

// Every icon a registry names must exist in the icon registry, or it silently renders as a pin.
describe('registry icons', () => {
	it('all exist in iconNames', () => {
		const names = new Set([...amenities.map((a) => a.icon), ...categorySeeds.map((c) => c.icon)]);
		const missing = [...names].filter((n) => !(iconNames as readonly string[]).includes(n));
		expect(missing).toEqual([]);
	});
});
