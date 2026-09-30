import { describe, expect, it } from 'vitest';
import { amenities, amenitiesSchema, parseAmenities } from './amenities.ts';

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
	it('reads stored JSON tolerantly, in registry order', () => {
		const parsed = parseAmenities({ cost: 'cheap', legacyKey: 1, outlets: true, wifi: false });
		expect(parsed).toEqual({ wifi: false, outlets: true });
		expect(Object.keys(parsed)).toEqual(['wifi', 'outlets']);
		expect(parseAmenities(null)).toEqual({});
		expect(parseAmenities('nonsense')).toEqual({});
	});
});
