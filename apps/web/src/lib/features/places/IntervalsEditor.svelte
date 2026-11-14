<script lang="ts">
// The opening periods of one row of weekdays or one special date: closed, open 24 hours, or up to three
// "open – close" periods (for example a lunch break). Every period is editable, so no edit drops another.
import { defaultInterval, type HoursInterval } from '@tercero/shared';
import { Button, Input } from '$ui';

/** Matches the schema's limit of periods per day. */
const MAX_PERIODS = 3;
const allDay: HoursInterval = { open: '00:00', close: '00:00' };

let {
	intervals,
	label,
	closable = true,
	onchange,
}: {
	intervals: HoursInterval[];
	/** Names the row for screen readers, e.g. "Mon–Fri" or "special hours 2026-12-25". */
	label: string;
	/** Offer "Mark closed". Weekly rows turn it off: a closed day is a day left out of every row. */
	closable?: boolean;
	onchange: (intervals: HoursInterval[]) => void;
} = $props();

const isAllDay = $derived(
	intervals.length === 1 && intervals[0]?.open === '00:00' && intervals[0]?.close === '00:00',
);
const edit = (i: number, key: 'open' | 'close', v: string) =>
	onchange(intervals.map((it, j) => (j === i ? { ...it, [key]: v } : it)));
</script>

{#if intervals.length === 0}
	<span class="text-ink-muted">Closed</span>
	<Button type="button" size="sm" variant="ghost" aria-label="Set {label} hours" onclick={() => onchange([{ ...defaultInterval }])}>Set hours</Button>
{:else if isAllDay}
	<span class="font-medium">Open 24 hours</span>
	<Button type="button" size="sm" variant="ghost" aria-label="Set {label} times" onclick={() => onchange([{ ...defaultInterval }])}>Set times</Button>
	{#if closable}<Button type="button" size="sm" variant="ghost" aria-label="Mark {label} closed" onclick={() => onchange([])}>Mark closed</Button>{/if}
{:else}
	{#each intervals as it, i (i)}
		<Input type="time" value={it.open} class="w-28 py-1.5" aria-label="{label} opens" oninput={(e) => edit(i, 'open', e.currentTarget.value)} />
		<span>–</span>
		<Input type="time" value={it.close} class="w-28 py-1.5" aria-label="{label} closes" oninput={(e) => edit(i, 'close', e.currentTarget.value)} />
		{#if intervals.length > 1}
			<Button type="button" size="sm" variant="ghost" aria-label="Remove period {i + 1} of {label}" onclick={() => onchange(intervals.filter((_, j) => j !== i))}>Remove</Button>
		{/if}
	{/each}
	<div class="flex w-full flex-wrap gap-1">
		{#if intervals.length < MAX_PERIODS}
			<Button type="button" size="sm" variant="ghost" aria-label="Add another period to {label}" onclick={() => onchange([...intervals, { open: '18:00', close: '22:00' }])}>Add period</Button>
		{/if}
		<Button type="button" size="sm" variant="ghost" aria-label="Open {label} 24 hours" onclick={() => onchange([{ ...allDay }])}>24 hours</Button>
		{#if closable}<Button type="button" size="sm" variant="ghost" aria-label="Mark {label} closed" onclick={() => onchange([])}>Mark closed</Button>{/if}
	</div>
{/if}
