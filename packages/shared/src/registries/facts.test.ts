import { describe, expect, it } from 'vitest';
import {
	applyFactsPatch,
	diffFacts,
	factKeys,
	factsPatchSchema,
	factsSchema,
	isFact,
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
		const next = applyFactsPatch(now, { meals: null, wifi: false });
		expect(next).toEqual({ wifi: false, food: 'Until 3' });
		expect(diffFacts(now, next)).toEqual({ meals: null, wifi: false });
	});
	it('reads a no as unknown when the fact has no way to say it', () => {
		expect(parseFacts({ lively: false, wifi: false })).toEqual({ wifi: false });
		expect(factsPatchSchema.parse({ lively: false, wifi: false })).toEqual({
			lively: null,
			wifi: false,
		});
	});
	it('filters on facts, never on a note', () => {
		expect([isFact('wifi'), isFact('work'), isFact('nosuchfact')]).toEqual([true, false, false]);
	});
});
