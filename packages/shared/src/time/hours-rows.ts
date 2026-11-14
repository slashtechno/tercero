import {
	defaultInterval,
	type HoursException,
	type HoursInterval,
	type Weekday,
	type WeeklyHours,
	weekdays,
} from './hours.ts';

/**
 * The editor's view of a week: rows of "these days, these periods". A day in no row is closed.
 * It converts to and from the stored `WeeklyHours`, so storage does not change.
 */
export type HoursRow = { days: Weekday[]; intervals: HoursInterval[] };

/** Open days that share the same periods become one row, in the order their first day appears. */
export function toRows(hours: WeeklyHours): HoursRow[] {
	const rows: HoursRow[] = [];
	for (const d of weekdays) {
		const intervals = hours[d];
		if (intervals.length === 0) continue;
		const same = rows.find((r) => JSON.stringify(r.intervals) === JSON.stringify(intervals));
		if (same) same.days.push(d);
		else rows.push({ days: [d], intervals });
	}
	return rows;
}

/** Rows back to a week. A day listed in two rows takes the later one. Rows with no days are ignored. */
export function fromRows(rows: HoursRow[], exceptions: HoursException[] = []): WeeklyHours {
	const week = Object.fromEntries(weekdays.map((d) => [d, [] as HoursInterval[]])) as Record<
		Weekday,
		HoursInterval[]
	>;
	for (const row of rows) for (const d of row.days) week[d] = row.intervals;
	return { ...week, exceptions };
}

/** What "Set hours" starts with: Monday to Friday, nine to five. */
export const defaultRows = (): HoursRow[] => [
	{ days: ['mon', 'tue', 'wed', 'thu', 'fri'], intervals: [{ ...defaultInterval }] },
];

/** Days that no row covers (shown as closed). */
export const closedDays = (rows: HoursRow[]): Weekday[] =>
	weekdays.filter((d) => !rows.some((r) => r.days.includes(d)));

/** Puts `day` in row `index` (or takes it out), removing it from every other row so a day is never listed twice. */
export function toggleDay(rows: HoursRow[], index: number, day: Weekday): HoursRow[] {
	const has = rows[index]?.days.includes(day);
	return rows.map((r, i) => {
		const others = r.days.filter((d) => d !== day);
		if (i !== index) return { ...r, days: others };
		return { ...r, days: has ? others : weekdays.filter((d) => d === day || r.days.includes(d)) };
	});
}
