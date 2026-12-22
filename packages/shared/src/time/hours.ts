import { TZDate } from '@date-fns/tz';
import { addDays, format, getDay, getHours, getMinutes, parseISO, subDays } from 'date-fns';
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
/** The same, but every day must be named. For a sender that could take a day it left out as "unchanged" (`mcp/tools.ts`). */
export const wholeWeekSchema = z.object({
	...(Object.fromEntries(weekdays.map((d) => [d, weeklyHoursSchema.shape[d].unwrap()])) as Record<
		Weekday,
		z.ZodArray<typeof hoursIntervalSchema>
	>),
	exceptions: weeklyHoursSchema.shape.exceptions.unwrap(),
});
export type WeeklyHours = z.infer<typeof weeklyHoursSchema>;

export function isValidTimeZone(tz: string): boolean {
	return !Number.isNaN(new TZDate(0, tz).getTime());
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
	const local = new TZDate(date, timeZone);
	return {
		date: format(local, 'yyyy-MM-dd'),
		day: weekdays[(getDay(local) + 6) % 7] as Weekday, // getDay: 0 = Sunday
		minutes: getHours(local) * 60 + getMinutes(local),
	};
}

/** The calendar day before a YYYY-MM-DD date. */
export function previousDate(ymd: string): string {
	return format(subDays(parseISO(ymd), 1), 'yyyy-MM-dd');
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

/** A stored "HH:MM" as people read it: "9 AM", "9:30 PM". */
export function formatTime(hhmm: string): string {
	const [h = 0, m = 0] = hhmm.split(':').map(Number);
	const minutes = m ? `:${String(m).padStart(2, '0')}` : '';
	return `${h % 12 || 12}${minutes} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Whether a place is open, and what comes next in words ("until 9 PM", "opens 8 AM tomorrow", or "" when nothing does). */
export type OpenStatus = { open: boolean; next: string };

/** When a place that is open now closes. Null when it is open around the clock. */
function closingTime(hours: WeeklyHours, date: Date, timeZone: string): string | null {
	const { date: today, day, minutes } = localTime(date, timeZone);
	const overnight = (i: HoursInterval) => toMinutes(i.close) <= toMinutes(i.open);
	const now =
		intervalsOn(hours, today, day).find(
			(i) => minutes >= toMinutes(i.open) && (overnight(i) || minutes < toMinutes(i.close)),
		) ??
		// Still open from yesterday.
		intervalsOn(hours, previousDate(today), previousDay(day)).find(
			(i) => overnight(i) && minutes < toMinutes(i.close),
		);
	return !now || (now.open === '00:00' && now.close === '00:00') ? null : now.close;
}

/** Null when the hours are unknown. */
export function openStatus(
	hours: WeeklyHours | null,
	date: Date,
	timeZone: string,
): OpenStatus | null {
	const open = isOpenAt(hours, date, timeZone);
	if (!hours || open === null) return null;
	const { date: today, day, minutes } = localTime(date, timeZone);
	if (open) {
		const closes = closingTime(hours, date, timeZone);
		return { open, next: closes ? `until ${formatTime(closes)}` : '' };
	}
	for (let ahead = 0; ahead <= 7; ahead++) {
		const ymd = format(addDays(parseISO(today), ahead), 'yyyy-MM-dd');
		const weekday = weekdays[(weekdays.indexOf(day) + ahead) % 7] as Weekday;
		const first = intervalsOn(hours, ymd, weekday)
			.map((i) => i.open)
			.filter((t) => ahead > 0 || toMinutes(t) > minutes)
			.sort()[0];
		if (!first) continue;
		const when = ahead === 0 ? '' : ahead === 1 ? ' tomorrow' : ` ${weekdayLabels[weekday]}`;
		return { open, next: `opens ${formatTime(first)}${when}` };
	}
	return { open, next: '' };
}

/** Exceptions that have not ended yet, soonest first. Past ones stay in the data and are ignored here. */
export function upcomingExceptions(hours: WeeklyHours, today: string): HoursException[] {
	return hours.exceptions.filter((e) => e.to >= today).sort((a, b) => a.from.localeCompare(b.from));
}

export function formatIntervals(intervals: HoursInterval[]): string {
	if (intervals.length === 0) return 'Closed';
	return intervals
		.map((i) =>
			i.open === '00:00' && i.close === '00:00'
				? 'Open 24 hours'
				: `${formatTime(i.open)}–${formatTime(i.close)}`,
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
	const day = (ymd: string) => format(parseISO(ymd), 'MMM d, yyyy');
	const dates = e.from === e.to ? day(e.from) : `${day(e.from)} to ${day(e.to)}`;
	return [dates, formatIntervals(e.intervals), e.note].filter(Boolean).join(', ');
}

/**
 * The week as rows, with runs of days that share the same hours merged: "Mon–Fri 8 AM–6 PM", "Sat–Sun Closed".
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
