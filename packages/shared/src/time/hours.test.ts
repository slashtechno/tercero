import { describe, expect, it } from 'vitest';
import {
	formatHours,
	groupHours,
	isOpenAt,
	isValidTimeZone,
	localTime,
	openStatus,
	parseHours,
	previousDate,
	pruneExceptions,
	upcomingExceptions,
	weeklyHoursSchema,
} from './hours.ts';

const tz = 'America/New_York';
// 2026-09-29 is a Tuesday. 16:00 UTC = 12:00 in New York (EDT, UTC-4).
const at = (iso: string) => new Date(iso);

describe('opening hours', () => {
	const hours = weeklyHoursSchema.parse({
		tue: [{ open: '08:00', close: '20:00' }],
		fri: [{ open: '18:00', close: '02:00' }],
		sun: [{ open: '00:00', close: '00:00' }],
	});

	it('reads local weekday and time', () => {
		expect(localTime(at('2026-09-29T16:00:00Z'), tz)).toEqual({
			date: '2026-09-29',
			day: 'tue',
			minutes: 720,
		});
	});
	it('reads local time across a daylight-saving change', () => {
		// US clocks jump from 02:00 to 03:00 on 2026-03-08, so 07:00 UTC is 03:00 EDT.
		expect(localTime(at('2026-03-08T07:00:00Z'), tz)).toMatchObject({ day: 'sun', minutes: 180 });
		// And fall back on 2026-11-01: 05:30 UTC is 01:30 EDT, 06:30 UTC is 01:30 EST.
		expect(localTime(at('2026-11-01T06:30:00Z'), tz).minutes).toBe(90);
	});
	it('finds the previous day and checks zone names', () => {
		expect(previousDate('2026-03-01')).toBe('2026-02-28');
		expect(previousDate('2026-01-01')).toBe('2025-12-31');
		expect(isValidTimeZone(tz)).toBe(true);
		expect(isValidTimeZone('Nope/Zone')).toBe(false);
	});
	it('is open inside an interval and closed outside', () => {
		expect(isOpenAt(hours, at('2026-09-29T16:00:00Z'), tz)).toBe(true);
		expect(isOpenAt(hours, at('2026-09-30T01:00:00Z'), tz)).toBe(false); // Tue 21:00
		expect(isOpenAt(hours, at('2026-09-30T16:00:00Z'), tz)).toBe(false); // Wed: no intervals
	});
	it('handles intervals past midnight', () => {
		expect(isOpenAt(hours, at('2026-10-03T05:00:00Z'), tz)).toBe(true); // Sat 01:00 (Fri spill)
		expect(isOpenAt(hours, at('2026-10-03T07:00:00Z'), tz)).toBe(false); // Sat 03:00
	});
	it('treats 00:00–00:00 as 24 hours and unknown as null', () => {
		expect(isOpenAt(hours, at('2026-10-04T15:00:00Z'), tz)).toBe(true); // Sun 11:00
		expect(isOpenAt(null, at('2026-10-04T15:00:00Z'), tz)).toBeNull();
	});
});

describe('hours exceptions', () => {
	const hours = weeklyHoursSchema.parse({
		tue: [{ open: '08:00', close: '20:00' }],
		wed: [{ open: '08:00', close: '20:00' }],
		exceptions: [
			{ from: '2026-09-29', to: '2026-09-29', note: 'Holiday' }, // Tue: closed all day
			{ from: '2026-12-24', to: '2026-12-25', intervals: [{ open: '10:00', close: '14:00' }] },
		],
	});
	it('closes the place on an exception day with no intervals', () => {
		expect(isOpenAt(hours, at('2026-09-29T16:00:00Z'), tz)).toBe(false); // Tue 12:00
	});
	it('uses the exception intervals instead of the weekly ones', () => {
		expect(isOpenAt(hours, at('2026-12-24T17:00:00Z'), tz)).toBe(true); // Thu 12:00
		expect(isOpenAt(hours, at('2026-12-24T22:00:00Z'), tz)).toBe(false); // Thu 17:00
	});
	it('keeps normal hours on other dates', () => {
		expect(isOpenAt(hours, at('2026-10-06T16:00:00Z'), tz)).toBe(true); // next Tue 12:00
	});
	it('accepts old data without exceptions and lists only upcoming ones', () => {
		expect(weeklyHoursSchema.parse({}).exceptions).toEqual([]);
		expect(upcomingExceptions(hours, '2026-10-01').map((e) => e.from)).toEqual(['2026-12-24']);
	});
});

describe('exception housekeeping', () => {
	const hours = weeklyHoursSchema.parse({
		exceptions: [
			{ from: '2026-01-01', to: '2026-01-01', note: 'Old holiday' },
			{ from: '2026-12-24', to: '2026-12-25', note: 'Christmas' },
		],
	});
	it('drops exceptions that are past in every time zone, and keeps the rest', () => {
		const kept = pruneExceptions(hours, at('2026-11-13T12:00:00Z')).exceptions;
		expect(kept.map((e) => e.note)).toEqual(['Christmas']);
	});
	it('prunes when it reads stored JSON, so the editor never shows old dates', () => {
		const stored = {
			exceptions: [{ from: '2020-01-01', to: '2020-01-02', intervals: [], note: '' }],
		};
		expect(parseHours(stored)?.exceptions).toEqual([]);
	});
	it('puts exceptions in the review text, so a reviewer sees a holiday closure', () => {
		expect(formatHours(hours)).toContain('Special: ');
		expect(formatHours(hours)).toContain('Dec 24, 2026 to Dec 25, 2026, Closed, Christmas');
	});
});

describe('groupHours', () => {
	const open = [{ open: '06:00', close: '22:00' }];
	it('merges a place open at the same hours every day into one row', () => {
		const h = weeklyHoursSchema.parse(
			Object.fromEntries(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => [d, open])),
		);
		expect(groupHours(h).map((r) => [r.label, r.text])).toEqual([['Every day', '6 AM–10 PM']]);
	});
	it('merges runs of days and keeps a different day apart', () => {
		const h = weeklyHoursSchema.parse({
			mon: open,
			tue: open,
			wed: open,
			sat: [{ open: '09:00', close: '12:00' }],
		});
		expect(groupHours(h).map((r) => r.label)).toEqual(['Mon–Wed', 'Thu–Fri', 'Sat', 'Sun']);
	});
});

describe('exception dates', () => {
	const make = (from: string, to = from) => ({ exceptions: [{ from, to, intervals: [] }] });
	it('rejects dates that are not on the calendar', () => {
		expect(weeklyHoursSchema.safeParse(make('2026-02-31')).success).toBe(false);
		expect(weeklyHoursSchema.safeParse(make('2026-13-01')).success).toBe(false);
	});
	it('accepts real dates, including 29 February in a leap year', () => {
		expect(weeklyHoursSchema.safeParse(make('2028-02-29')).success).toBe(true);
	});
});

describe('overlapping exceptions', () => {
	it('lets the last one win, so a market day can sit inside a closure', () => {
		const hours = weeklyHoursSchema.parse({
			tue: [{ open: '09:00', close: '17:00' }],
			exceptions: [
				{ from: '2026-09-28', to: '2026-09-30', intervals: [], note: 'Closed' },
				{ from: '2026-09-29', to: '2026-09-29', intervals: [{ open: '10:00', close: '14:00' }] },
			],
		});
		// Tuesday 2026-09-29, 12:00 in New York.
		expect(isOpenAt(hours, new Date('2026-09-29T16:00:00Z'), 'America/New_York')).toBe(true);
	});
});

describe('openStatus', () => {
	const hours = weeklyHoursSchema.parse({
		mon: [{ open: '08:00', close: '18:00' }],
		tue: [{ open: '09:30', close: '02:00' }],
		sat: [{ open: '00:00', close: '00:00' }],
	});
	const at = (iso: string) => openStatus(hours, new Date(iso), 'UTC');

	// 2026-06-01 is a Monday.
	it.each([
		['2026-06-01T10:00Z', true, 'until 6 PM'],
		['2026-06-01T07:00Z', false, 'opens 8 AM'],
		['2026-06-01T19:00Z', false, 'opens 9:30 AM tomorrow'],
		['2026-06-03T01:00Z', true, 'until 2 AM'],
		['2026-06-03T12:00Z', false, 'opens 12 AM Sat'],
		['2026-06-06T12:00Z', true, ''],
	])('%s', (iso, open, next) => {
		expect(at(iso)).toEqual({ open, next });
	});
	it('is unknown without hours', () => {
		expect(openStatus(null, new Date(), 'UTC')).toBeNull();
	});
});
