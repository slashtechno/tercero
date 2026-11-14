<script lang="ts">
// Weekly hours editor. `null` = unknown (different from "closed every day").
import {
	defaultInterval,
	type HoursException,
	type HoursInterval,
	localTime,
	type Weekday,
	type WeeklyHours,
	weekdayLabels,
	weekdays,
} from '@tercero/shared';
import { plural } from '$lib/format/text.ts';
import { Button, Input, Section, Sections, Segmented } from '$ui';
import IntervalsEditor from './IntervalsEditor.svelte';

const hoursChoices = [
	{ value: '', label: 'Unknown' },
	{ value: 'set', label: 'Set hours' },
];

// Dates are the community's, so "today" is too (an editor in another zone would otherwise be a day off).
let {
	value = $bindable<WeeklyHours | null>(null),
	timezone,
}: { value?: WeeklyHours | null; timezone: string } = $props();

// Switching to Unknown keeps what was entered, so a mis-tap on the switch loses nothing.
let stashed: WeeklyHours | null = null;
function setKnown(choice: string) {
	if (choice === 'set') value = stashed ?? value ?? empty();
	else if (value) {
		stashed = value;
		value = null;
	}
}

const empty = (): WeeklyHours => ({
	...(Object.fromEntries(weekdays.map((d) => [d, [{ ...defaultInterval }]])) as Record<
		Weekday,
		HoursInterval[]
	>),
	exceptions: [],
});
const setDay = (d: Weekday, intervals: HoursInterval[]) => {
	if (value) value = { ...value, [d]: intervals };
};
const copyMondayToWeekdays = () => {
	if (!value) return;
	const mon = value.mon;
	value = { ...value, tue: mon, wed: mon, thu: mon, fri: mon };
};

const todayYmd = () => localTime(new Date(), timezone).date;
const editException = (i: number, patch: Partial<HoursException>) => {
	if (!value) return;
	value = {
		...value,
		exceptions: value.exceptions.map((e, j) => (j === i ? { ...e, ...patch } : e)),
	};
};
const removeException = (i: number) => {
	if (!value) return;
	value = { ...value, exceptions: value.exceptions.filter((_, j) => j !== i) };
};
const addException = () => {
	if (!value) return;
	const today = todayYmd();
	value = {
		...value,
		exceptions: [...value.exceptions, { from: today, to: today, intervals: [], note: '' }],
	};
};
</script>

<Sections>
<Section title="Opening hours" status={value ? 'added' : 'Optional'} open={!!value}>
<div class="space-y-3">
	<Segmented label="Opening hours" options={hoursChoices} value={value ? 'set' : ''} onchange={setKnown} />
	{#if value}
		{#each weekdays as d (d)}
			<div class="flex flex-wrap items-center gap-2 text-sm">
				<span class="w-10 font-medium">{weekdayLabels[d]}</span>
				<IntervalsEditor intervals={value[d]} label={weekdayLabels[d]} onchange={(v) => setDay(d, v)} />
			</div>
		{/each}
		<p class="text-xs text-ink-muted">A closing time before the opening time runs past midnight; 00:00–00:00 is 24 hours.</p>
		<div class="flex gap-2">
			<Button type="button" size="sm" variant="ghost" onclick={copyMondayToWeekdays}>Copy Mon to Tue–Fri</Button>
		</div>
		<Section title="Special hours and holidays" status={value.exceptions.length ? plural(value.exceptions.length, 'date') : 'Optional'} open={value.exceptions.length > 0}>
		<div class="space-y-2">
			{#each value.exceptions as ex, i (i)}
				<div class="space-y-2 rounded-xl border border-line p-2 text-sm">
					<div class="flex flex-wrap items-center gap-2">
						<Input type="date" value={ex.from} min={todayYmd()} class="w-40 py-1.5" aria-label="First date of special hours" oninput={(e) => editException(i, { from: e.currentTarget.value })} />
						<span>–</span>
						<Input type="date" value={ex.to} min={todayYmd()} class="w-40 py-1.5" aria-label="Last date of special hours" oninput={(e) => editException(i, { to: e.currentTarget.value })} />
						<Button type="button" size="sm" variant="ghost" aria-label="Remove special hours {ex.from}" onclick={() => removeException(i)}>Remove</Button>
					</div>
					<div class="flex flex-wrap items-center gap-2">
						<IntervalsEditor intervals={ex.intervals} label="special hours {ex.from}" onchange={(v) => editException(i, { intervals: v })} />
					</div>
					<Input value={ex.note} placeholder="Note (for example, public holiday)" class="py-1.5" aria-label="Special hours note {ex.from}" maxlength={100} oninput={(e) => editException(i, { note: e.currentTarget.value })} />
				</div>
			{/each}
			<p class="text-xs text-ink-muted">Special hours replace the weekly hours on these dates. Set them to closed for a holiday.</p>
			<Button type="button" size="sm" variant="secondary" onclick={addException}>Add special hours</Button>
		</div>
		</Section>
	{/if}
</div>
</Section>
</Sections>
