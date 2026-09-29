import { describe, expect, it } from 'vitest';
import { amenities, amenitiesSchema } from './amenities.ts';

describe('amenity registry', () => {
	it('has unique keys', () => {
		const keys = amenities.map((a) => a.key);
		expect(new Set(keys).size).toBe(keys.length);
	});
	it('derives a schema that accepts partial data and strips unknown keys', () => {
		const parsed = amenitiesSchema.parse({ wifi: true, cost: 'free', legacyKey: 1 });
		expect(parsed).toEqual({ wifi: true, cost: 'free' });
	});
	it('rejects invalid enum values', () => {
		expect(() => amenitiesSchema.parse({ cost: 'cheap' })).toThrow();
	});
});
