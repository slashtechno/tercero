import { describe, expect, it } from 'vitest';
import { isOpenAt, weeklyHoursSchema } from './hours.ts';
import { closedDays, defaultRows, fromRows, toggleDay, toRows } from './hours-rows.ts';

const nine = { open: '09:00', close: '17:00' };
const ten = { open: '10:00', close: '14:00' };

describe('hours rows', () => {
	it('groups days with the same periods, even when they are not next to each other', () => {
		const week = fromRows([
			{ days: ['mon', 'wed'], intervals: [nine] },
			{ days: ['tue'], intervals: [ten] },
		]);
		expect(toRows(week)).toEqual([
			{ days: ['mon', 'wed'], intervals: [nine] },
			{ days: ['tue'], intervals: [ten] },
		]);
	});
	it('round-trips split hours and keeps exceptions', () => {
		const split = [
			{ open: '08:00', close: '12:00' },
			{ open: '13:00', close: '18:00' },
		];
		const exceptions = [{ from: '2099-12-25', to: '2099-12-25', intervals: [], note: 'Closed' }];
		const week = fromRows([{ days: ['mon'], intervals: split }], exceptions);
		expect(weeklyHoursSchema.safeParse(week).success).toBe(true);
		expect(toRows(week)).toEqual([{ days: ['mon'], intervals: split }]);
		expect(week.exceptions).toEqual(exceptions);
	});
	it('treats days in no row as closed', () => {
		const rows = defaultRows();
		expect(closedDays(rows)).toEqual(['sat', 'sun']);
		const week = fromRows(rows);
		expect(week.sat).toEqual([]);
		// 2026-09-29 is a Tuesday; 16:00 UTC is 12:00 in New York.
		expect(isOpenAt(week, new Date('2026-09-29T16:00:00Z'), 'America/New_York')).toBe(true);
		expect(isOpenAt(week, new Date('2026-10-03T16:00:00Z'), 'America/New_York')).toBe(false);
	});
	it('moves a day between rows instead of listing it twice', () => {
		const rows = [
			{ days: ['mon', 'tue'], intervals: [nine] },
			{ days: ['wed'], intervals: [ten] },
		] as const;
		const moved = toggleDay([...rows] as never, 1, 'tue');
		expect(moved[0]?.days).toEqual(['mon']);
		expect(moved[1]?.days).toEqual(['tue', 'wed']);
		expect(toggleDay(moved, 1, 'tue')[1]?.days).toEqual(['wed']);
	});
});
