const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const steps: [Intl.RelativeTimeFormatUnit, number][] = [
	['year', 365 * 86400],
	['month', 30 * 86400],
	['week', 7 * 86400],
	['day', 86400],
	['hour', 3600],
	['minute', 60],
];

/** "3 days ago", "last month". */
export function timeAgo(date: string | Date): string {
	const seconds = (new Date(date).getTime() - Date.now()) / 1000;
	for (const [unit, size] of steps)
		if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
	return 'just now';
}

export const formatDate = (date: string | Date) =>
	new Date(date).toLocaleDateString(undefined, { dateStyle: 'medium' });

const exact = new Intl.DateTimeFormat(undefined, {
	year: 'numeric',
	month: 'short',
	day: 'numeric',
	hour: 'numeric',
	minute: '2-digit',
	timeZoneName: 'short',
});

/** "Dec 8, 2026, 4:12 PM EST", in the time zone of the person who reads it. */
export const exactTime = (date: string | Date) => exact.format(new Date(date));

export function daysSince(date: string | Date): number {
	return (Date.now() - new Date(date).getTime()) / 86_400_000;
}
