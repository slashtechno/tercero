import { describe, expect, it } from 'vitest';
import { placePatchSchema } from './place.ts';

describe('placePatchSchema', () => {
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
