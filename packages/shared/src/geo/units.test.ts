import { describe, expect, it } from 'vitest';
import { boundsText, parseBounds, parseLatLng } from './parse.ts';
import { defaultUnits, formatDistance, kmToUnit, unitToKm } from './units.ts';

describe('formatDistance', () => {
	it('uses metres under a kilometre and kilometres above', () => {
		expect(formatDistance(0.35, 'metric', 'en-US')).toBe('350 m');
		expect(formatDistance(1.24, 'metric', 'en-US')).toBe('1.2 km');
	});
	it('uses feet for short distances and miles above', () => {
		expect(formatDistance(0.1, 'imperial', 'en-US')).toBe('350 ft');
		expect(formatDistance(2, 'imperial', 'en-US')).toBe('1.2 mi');
	});
});

it('converts between kilometres and the chosen unit', () => {
	expect(kmToUnit(16.09344, 'imperial')).toBeCloseTo(10);
	expect(unitToKm(10, 'imperial')).toBeCloseTo(16.09344);
	expect(unitToKm(5, 'metric')).toBe(5);
});

it('picks miles for US and GB locales only', () => {
	expect(defaultUnits('en-US')).toBe('imperial');
	expect(defaultUnits('en-GB')).toBe('imperial');
	expect(defaultUnits('de-DE')).toBe('metric');
	expect(defaultUnits('en')).toBe('metric');
	expect(defaultUnits(undefined)).toBe('metric');
});

describe('parseLatLng', () => {
	it('reads coordinates written in common ways', () => {
		expect(parseLatLng('40.7128, -74.0060')).toEqual({ lat: 40.7128, lng: -74.006 });
		expect(parseLatLng(' 51.5 -0.12 ')).toEqual({ lat: 51.5, lng: -0.12 });
	});
	it('rejects names and out-of-range numbers', () => {
		expect(parseLatLng('Portland')).toBeNull();
		expect(parseLatLng('95, 10')).toBeNull();
		expect(parseLatLng('10, 200')).toBeNull();
	});
});

describe('map bounds', () => {
	it('cuts a map panned past the edge of the world down to a box the API accepts', () => {
		const text = boundsText({ south: -95, west: -200, north: 95, east: 190 });
		expect(parseBounds(text)).toEqual({ south: -90, west: -180, north: 90, east: 180 });
	});
	it('rejects text that is not a box', () => {
		for (const bad of ['', '1,2,3', '1,2,x,4', '1,,3,4', '5,1,2,3', '-95,0,1,1'])
			expect(parseBounds(bad)).toBeNull();
	});
});
