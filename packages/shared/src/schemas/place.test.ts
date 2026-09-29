import { describe, expect, it } from 'vitest';
import { placePatchSchema } from './place.ts';

describe('placePatchSchema', () => {
	it('keeps only the fields that were sent (no defaults filled in)', () => {
		expect(placePatchSchema.parse({ hours: null })).toEqual({ hours: null });
		expect(Object.keys(placePatchSchema.parse({ phone: '555' }))).toEqual(['phone']);
	});
});
