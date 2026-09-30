import { describe, expect, it } from 'vitest';
import { placeDetailsSchema, placePatchSchema } from './place.ts';

describe('placePatchSchema', () => {
	it('keeps only the fields that were sent (no defaults filled in)', () => {
		expect(placePatchSchema.parse({ hours: null })).toEqual({ hours: null });
		expect(Object.keys(placePatchSchema.parse({ phone: '555' }))).toEqual(['phone']);
	});
	it('accepts only http(s) websites', () => {
		const ok = (website: string) => placePatchSchema.safeParse({ website }).success;
		expect(ok('https://example.com')).toBe(true);
		expect(ok('http://example.com/a')).toBe(true);
		expect(ok('')).toBe(true);
		expect(ok('javascript:alert(1)')).toBe(false);
		expect(ok('ftp://example.com')).toBe(false);
		expect(ok('example.com')).toBe(false);
	});
});

describe('placeDetailsSchema messages', () => {
	it('explains a missing name and category in words', () => {
		const r = placeDetailsSchema.safeParse({ location: { lat: 0, lng: 0 } });
		const byField = Object.fromEntries(
			(r.error?.issues ?? []).map((i) => [String(i.path[0]), i.message]),
		);
		expect(byField.name).toBe('Give the place a name');
		expect(byField.categorySlug).toBe('Pick a category');
	});
});
