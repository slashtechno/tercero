import { z } from 'zod';

/**
 * Weekly opening hours. Stored in Place.hours (null = unknown) and interpreted in the community's timezone.
 * A day maps to a list of intervals; [] means closed that day. An interval whose `close` is at or before
 * its `open` runs past midnight (so 00:00–00:00 is open 24 hours).
 */
export const weekdays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type Weekday = (typeof weekdays)[number];

export const weekdayLabels: Record<Weekday, string> = {
	mon: 'Mon',
	tue: 'Tue',
	wed: 'Wed',
	thu: 'Thu',
	fri: 'Fri',
	sat: 'Sat',
	sun: 'Sun',
};

const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'HH:MM (24-hour)');
export const hoursIntervalSchema = z.object({ open: timeSchema, close: timeSchema });
export type HoursInterval = z.infer<typeof hoursIntervalSchema>;

export const weeklyHoursSchema = z.object(
	Object.fromEntries(
		weekdays.map((d) => [d, z.array(hoursIntervalSchema).max(3).default([])]),
	) as Record<Weekday, z.ZodDefault<z.ZodArray<typeof hoursIntervalSchema>>>,
);
export type WeeklyHours = z.infer<typeof weeklyHoursSchema>;

export function isValidTimeZone(tz: string): boolean {
	try {
		new Intl.DateTimeFormat('en-US', { timeZone: tz });
		return true;
	} catch {
		return false;
	}
}

const toMinutes = (hhmm: string) => {
	const [h = 0, m = 0] = hhmm.split(':').map(Number);
	return h * 60 + m;
};

/** Weekday and minutes-since-midnight of `date` in `timeZone`. */
export function localTime(date: Date, timeZone: string): { day: Weekday; minutes: number } {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone,
		weekday: 'short',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23',
	}).formatToParts(date);
	const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
	const day = get('weekday').toLowerCase().slice(0, 3) as Weekday;
	return { day, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

const previousDay = (d: Weekday): Weekday =>
	weekdays[(weekdays.indexOf(d) + weekdays.length - 1) % weekdays.length] as Weekday;

/** True/false when hours are known, null when they are not (unknown is not "closed"). */
export function isOpenAt(hours: WeeklyHours | null, date: Date, timeZone: string): boolean | null {
	if (!hours) return null;
	const { day, minutes } = localTime(date, timeZone);
	const today = hours[day].some((i) => {
		const open = toMinutes(i.open);
		const close = toMinutes(i.close);
		return close > open ? minutes >= open && minutes < close : minutes >= open;
	});
	// Yesterday's overnight intervals that have not closed yet.
	const spill = hours[previousDay(day)].some((i) => {
		const close = toMinutes(i.close);
		return close <= toMinutes(i.open) && minutes < close;
	});
	return today || spill;
}

export function formatIntervals(intervals: HoursInterval[]): string {
	if (intervals.length === 0) return 'Closed';
	return intervals
		.map((i) =>
			i.open === '00:00' && i.close === '00:00' ? 'Open 24 hours' : `${i.open}–${i.close}`,
		)
		.join(', ');
}

/** Parses stored JSON; anything invalid is treated as unknown rather than crashing a page. */
export function parseHours(raw: unknown): WeeklyHours | null {
	if (raw === null || raw === undefined) return null;
	const r = weeklyHoursSchema.safeParse(raw);
	return r.success ? r.data : null;
}
