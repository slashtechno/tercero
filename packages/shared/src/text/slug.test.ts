import { describe, expect, it } from 'vitest';
import { slugify, uniqueSlug } from './slug.ts';

describe('slugify', () => {
	it('lowercases, strips accents and joins words with dashes', () => {
		expect(slugify('Café Müller')).toBe('cafe-mueller');
		expect(slugify("Joe's  Place!!")).toBe('joes-place');
	});
	it('keeps camelCase words together', () => {
		expect(slugify('fooBar Place')).toBe('foobar-place');
	});
	it('transliterates scripts that are not Latin', () => {
		expect(slugify('Кофейня')).toBe('kofeynya');
	});
	it('gives an empty string when nothing can be read', () => {
		expect(slugify('東京')).toBe('');
	});
	it('stops at 64 characters without a trailing dash', () => {
		const out = slugify(`${'a'.repeat(63)} b`);
		expect(out.length).toBeLessThanOrEqual(64);
		expect(out.endsWith('-')).toBe(false);
	});
});

describe('uniqueSlug', () => {
	it('adds -2, -3 until free, and falls back to "place"', async () => {
		const taken = new Set(['cafe', 'cafe-2']);
		expect(await uniqueSlug('Café', async (s) => taken.has(s))).toBe('cafe-3');
		expect(await uniqueSlug('東京', async () => false)).toBe('place');
	});
});
