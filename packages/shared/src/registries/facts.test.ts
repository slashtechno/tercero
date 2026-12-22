import { describe, expect, it } from 'vitest';
import {
	applyFactsPatch,
	diffFacts,
	factKeys,
	factsSchema,
	hideMemberNotes,
	parseFacts,
} from './facts.ts';

describe('facts', () => {
	it('has a unique key for every fact and topic', () => {
		const keys = factKeys.map((k) => k.key);
		expect(new Set(keys).size).toBe(keys.length);
	});
	it('refuses a wrong value that comes in, but reads around one that is stored', () => {
		expect(() => factsSchema.parse({ wifi: 'maybe' })).toThrow();
		expect(parseFacts({ wifi: 'maybe', removedFact: true, meals: false, food: ' ' })).toEqual({
			meals: false,
		});
		expect(parseFacts(null)).toEqual({});
	});
	it('changes only what a patch names, and null goes back to unknown', () => {
		const now = { wifi: true, meals: true, food: 'Until 3' };
		const next = applyFactsPatch(now, { meals: null, quiet: false });
		expect(next).toEqual({ wifi: true, food: 'Until 3', quiet: false });
		expect(diffFacts(now, next)).toEqual({ meals: null, quiet: false });
	});
	it('hides the Wi-Fi note from people who are not signed in', () => {
		expect(hideMemberNotes({ wifi: true, work: 'secret', food: 'Until 3' })).toEqual({
			wifi: true,
			food: 'Until 3',
		});
	});
});
