import { describe, expect, it } from 'vitest';
import { categorySeeds } from './categories.ts';
import { quickFacts } from './facts.ts';
import { iconNames } from './icons.ts';

// Every icon a registry names must exist in the icon registry, or it silently renders as a pin.
describe('registry icons', () => {
	it('all exist in iconNames', () => {
		const names = new Set([...quickFacts.map((f) => f.quick), ...categorySeeds.map((c) => c.icon)]);
		const missing = [...names].filter((n) => n && !(iconNames as readonly string[]).includes(n));
		expect(missing).toEqual([]);
	});
});
