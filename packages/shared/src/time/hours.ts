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

/**
 * A date range (local dates, both ends included) that replaces the weekly hours.
 * Use it for holidays, special events, and seasonal closures. `intervals: []` means closed.
 */
const dateSchema = z
	.string()
	.regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD')
	.refine((s) => {
		const d = new Date(`${s}T00:00:00Z`);
		return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
	}, 'Not a real date');

/** What "Set hours" starts a closed day (or a new schedule) with. */
export const defaultInterval = { open: '09:00', close: '17:00' } as const;
export const hoursExceptionSchema = z
	.object({
		from: dateSchema,
		to: dateSchema,
		intervals: z.array(hoursIntervalSchema).max(3).default([]),
		note: z.string().trim().max(100).default(''),
	})
	.refine((e) => e.from <= e.to, { message: '"to" must not be before "from"' });
export type HoursException = z.infer<typeof hoursExceptionSchema>;

export const weeklyHoursSchema = z.object({
	...(Object.fromEntries(
		weekdays.map((d) => [d, z.array(hoursIntervalSchema).max(3).default([])]),
	) as Record<Weekday, z.ZodDefault<z.ZodArray<typeof hoursIntervalSchema>>>),
	exceptions: z.array(hoursExceptionSchema).max(40).default([]),
});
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

/** Local date (YYYY-MM-DD), weekday, and minutes-since-midnight of `date` in `timeZone`. */
export function localTime(
	date: Date,
	timeZone: string,
): { date: string; day: Weekday; minutes: number } {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		weekday: 'short',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23',
	}).formatToParts(date);
	const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
	const day = get('weekday').toLowerCase().slice(0, 3) as Weekday;
	return {
		date: `${get('year')}-${get('month')}-${get('day')}`,
		day,
		minutes: Number(get('hour')) * 60 + Number(get('minute')),
	};
}

/** The calendar day before a YYYY-MM-DD date. */
export function previousDate(ymd: string): string {
	const d = new Date(`${ymd}T00:00:00Z`);
	d.setUTCDate(d.getUTCDate() - 1);
	return d.toISOString().slice(0, 10);
}

/**
 * The opening intervals for one local date. An exception wins over the weekly hours. When exceptions overlap,
 * the last one in the list wins, so a later override (a market day inside a closure) takes effect.
 */
export function intervalsOn(hours: WeeklyHours, ymd: string, day: Weekday): HoursInterval[] {
	const exception = hours.exceptions.findLast((e) => e.from <= ymd && ymd <= e.to);
	return exception ? exception.intervals : hours[day];
}

const previousDay = (d: Weekday): Weekday =>
	weekdays[(weekdays.indexOf(d) + weekdays.length - 1) % weekdays.length] as Weekday;

/** True/false when hours are known, null when they are not (unknown is not "closed"). */
export function isOpenAt(hours: WeeklyHours | null, date: Date, timeZone: string): boolean | null {
	if (!hours) return null;
	const { date: ymd, day, minutes } = localTime(date, timeZone);
	const today = intervalsOn(hours, ymd, day).some((i) => {
		const open = toMinutes(i.open);
		const close = toMinutes(i.close);
		return close > open ? minutes >= open && minutes < close : minutes >= open;
	});
	// Yesterday's overnight intervals that have not closed yet.
	const spill = intervalsOn(hours, previousDate(ymd), previousDay(day)).some((i) => {
		const close = toMinutes(i.close);
		return close <= toMinutes(i.open) && minutes < close;
	});
	return today || spill;
}

/** Exceptions that have not ended yet, soonest first. Past ones stay in the data and are ignored here. */
export function upcomingExceptions(hours: WeeklyHours, today: string): HoursException[] {
	return hours.exceptions.filter((e) => e.to >= today).sort((a, b) => a.from.localeCompare(b.from));
}

export function formatIntervals(intervals: HoursInterval[]): string {
	if (intervals.length === 0) return 'Closed';
	return intervals
		.map((i) =>
			i.open === '00:00' && i.close === '00:00' ? 'Open 24 hours' : `${i.open}–${i.close}`,
		)
		.join(', ');
}

/**
 * Drops exceptions that ended before yesterday in UTC. That is past in every time zone, so no zone lookup is needed.
 * Reads and writes both call it, so old holidays never pile up and nobody has to clean them by hand.
 */
export function pruneExceptions(hours: WeeklyHours, now: Date = new Date()): WeeklyHours {
	const cutoff = previousDate(now.toISOString().slice(0, 10));
	return { ...hours, exceptions: hours.exceptions.filter((e) => e.to >= cutoff) };
}

/** One exception as a line of text: the dates, the hours, and the note. */
export function formatException(e: HoursException): string {
	const dates = e.from === e.to ? e.from : `${e.from} to ${e.to}`;
	return [dates, formatIntervals(e.intervals), e.note].filter(Boolean).join(', ');
}

/**
 * The week as rows, with runs of days that share the same hours merged: "Mon–Fri 08:00–18:00", "Sat–Sun Closed".
 * A run never wraps past Sunday, and a place open at the same hours every day becomes one row, "Every day".
 */
export function groupHours(h: WeeklyHours): { label: string; text: string; days: Weekday[] }[] {
	const rows: { label: string; text: string; days: Weekday[] }[] = [];
	for (const d of weekdays) {
		const text = formatIntervals(h[d]);
		const last = rows.at(-1);
		if (last && last.text === text) last.days.push(d);
		else rows.push({ label: '', text, days: [d] });
	}
	for (const row of rows) {
		const first = row.days[0] as Weekday;
		const end = row.days.at(-1) as Weekday;
		row.label =
			row.days.length === 7
				? 'Every day'
				: row.days.length === 1
					? weekdayLabels[first]
					: `${weekdayLabels[first]}–${weekdayLabels[end]}`;
	}
	return rows;
}

/** The whole schedule as text, for places that show a change (the review diff). */
export function formatHours(h: WeeklyHours): string {
	const week = groupHours(h)
		.map((r) => `${r.label} ${r.text}`)
		.join('; ');
	return h.exceptions.length
		? `${week}. Special: ${h.exceptions.map(formatException).join('; ')}`
		: week;
}

/** Parses stored JSON; anything invalid is treated as unknown rather than crashing a page. */
export function parseHours(raw: unknown): WeeklyHours | null {
	if (raw === null || raw === undefined) return null;
	const r = weeklyHoursSchema.safeParse(raw);
	return r.success ? pruneExceptions(r.data) : null;
}
