import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { amenities } from './amenities.ts';
import { categorySeeds } from './categories.ts';

// Every icon a registry names must exist in the web icon set, or it silently renders as a pin.
const iconSource = readFileSync(
	resolve(import.meta.dirname, '../../../../apps/web/src/lib/ui/Icon.svelte'),
	'utf8',
);

describe('registry icons', () => {
	it('all exist in $ui/Icon.svelte', () => {
		const names = new Set([...amenities.map((a) => a.icon), ...categorySeeds.map((c) => c.icon)]);
		const missing = [...names].filter((n) => !new RegExp(`^\\t${n}:`, 'm').test(iconSource));
		expect(missing).toEqual([]);
	});
});
