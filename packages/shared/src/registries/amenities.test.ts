import { describe, expect, it } from 'vitest';
import {
	amenities,
	amenitiesSchema,
	hideMemberOnly,
	isApplicable,
	parseAmenities,
} from './amenities.ts';

describe('amenitiesSchema', () => {
	it('drops answers that do not apply instead of storing them', () => {
		const out = amenitiesSchema.parse({ price: 'free', purchaseRequired: true, wifi: true });
		expect(out).toEqual({ price: 'free', wifi: true });
	});
});

describe('amenity registry', () => {
	it('has unique keys', () => {
		const keys = amenities.map((a) => a.key);
		expect(new Set(keys).size).toBe(keys.length);
	});
	it('derives a schema that accepts partial data and strips unknown keys', () => {
		const parsed = amenitiesSchema.parse({ wifi: true, price: 'free', legacyKey: 1 });
		expect(parsed).toEqual({ wifi: true, price: 'free' });
	});
	it('rejects invalid enum values', () => {
		expect(() => amenitiesSchema.parse({ price: 'cheap' })).toThrow();
	});
	it('reads stored JSON tolerantly, in registry order', () => {
		const parsed = parseAmenities({ price: 'cheap', legacyKey: 1, outlets: true, wifi: false });
		expect(parsed).toEqual({ wifi: false, outlets: true });
		expect(Object.keys(parsed)).toEqual(['wifi', 'outlets']);
		expect(parseAmenities(null)).toEqual({});
		expect(parseAmenities('nonsense')).toEqual({});
	});
});

describe('amenity dependencies and visibility', () => {
	it('drops a child whose parent is not set', () => {
		expect(parseAmenities({ restroom: false, restroomNeutral: true })).toEqual({ restroom: false });
		expect(parseAmenities({ restroom: true, restroomNeutral: true })).toEqual({
			restroom: true,
			restroomNeutral: true,
		});
		expect(parseAmenities({ parking: 'none', parkingLimit: '2 hours' })).toEqual({
			parking: 'none',
		});
	});
	it('only points at parents that exist and come first', () => {
		const keys = amenities.map((a) => a.key as string);
		const parentOf = (a: { requires?: string; hiddenWhen?: { key: string } }) =>
			[a.requires, a.hiddenWhen?.key].filter((k): k is string => !!k);
		for (const a of amenities as readonly {
			key: string;
			requires?: string;
			hiddenWhen?: { key: string };
		}[])
			for (const parent of parentOf(a)) {
				expect(keys.indexOf(parent)).toBeGreaterThanOrEqual(0);
				expect(keys.indexOf(parent)).toBeLessThan(keys.indexOf(a.key));
			}
	});
	it('hides members-only values from anonymous readers', () => {
		const attrs = parseAmenities({ wifi: true, wifiPassword: 'secret' });
		expect(hideMemberOnly(attrs)).toEqual({ wifi: true });
	});
});

describe('isApplicable', () => {
	it('hides "purchase required" for a free place and drops its value', () => {
		const def = amenities.find((a) => a.key === 'purchaseRequired');
		expect(def && isApplicable(def, { price: 'free' })).toBe(false);
		expect(def && isApplicable(def, { price: 'low' })).toBe(true);
		expect(parseAmenities({ price: 'free', purchaseRequired: true })).toEqual({ price: 'free' });
	});
});
