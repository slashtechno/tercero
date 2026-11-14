<script lang="ts">
// Weekly hours editor. `null` = unknown (different from "closed every day").
import {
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

const hoursChoices = [
	{ value: '', label: 'Unknown' },
	{ value: 'set', label: 'Set hours' },
];

let { value = $bindable<WeeklyHours | null>(null) }: { value?: WeeklyHours | null } = $props();

// Switching to Unknown keeps what was entered, so a mis-tap on the switch loses nothing.
let stashed: WeeklyHours | null = null;
function setKnown(choice: string) {
	if (choice === 'set') value = stashed ?? value ?? empty();
	else {
		stashed = value;
		value = null;
	}
}

const empty = (): WeeklyHours => ({
	...(Object.fromEntries(weekdays.map((d) => [d, [{ open: '09:00', close: '17:00' }]])) as Record<
		Weekday,
		HoursInterval[]
	>),
	exceptions: [],
});
const setDay = (d: Weekday, intervals: HoursInterval[]) => {
	if (value) value = { ...value, [d]: intervals };
};
const edit = (d: Weekday, i: number, key: 'open' | 'close', v: string) =>
	setDay(
		d,
		(value?.[d] ?? []).map((it, j) => (j === i ? { ...it, [key]: v } : it)),
	);
const copyMondayToWeekdays = () => {
	if (!value) return;
	const mon = value.mon;
	value = { ...value, tue: mon, wed: mon, thu: mon, fri: mon };
};

const todayYmd = () => localTime(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone).date;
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
const editExceptionTime = (i: number, key: 'open' | 'close', v: string) => {
	const first = value?.exceptions[i]?.intervals[0] ?? { open: '09:00', close: '17:00' };
	editException(i, { intervals: [{ ...first, [key]: v }] });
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
				{#if value[d].length === 0}
					<span class="text-ink-muted">Closed</span>
					<Button type="button" size="sm" variant="ghost" aria-label="Set {weekdayLabels[d]} hours" onclick={() => setDay(d, [{ open: '09:00', close: '17:00' }])}>Set hours</Button>
				{:else}
					{#each value[d] as it, i (i)}
						<Input type="time" value={it.open} class="w-28 py-1.5" aria-label="{weekdayLabels[d]} opens" oninput={(e) => edit(d, i, 'open', e.currentTarget.value)} />
						<span>–</span>
						<Input type="time" value={it.close} class="w-28 py-1.5" aria-label="{weekdayLabels[d]} closes" oninput={(e) => edit(d, i, 'close', e.currentTarget.value)} />
					{/each}
					<Button type="button" size="sm" variant="ghost" aria-label="Mark {weekdayLabels[d]} closed" onclick={() => setDay(d, [])}>Mark closed</Button>
				{/if}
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
						<Input type="date" value={ex.from} class="w-40 py-1.5" aria-label="First date of special hours" oninput={(e) => editException(i, { from: e.currentTarget.value })} />
						<span>–</span>
						<Input type="date" value={ex.to} class="w-40 py-1.5" aria-label="Last date of special hours" oninput={(e) => editException(i, { to: e.currentTarget.value })} />
						<Button type="button" size="sm" variant="ghost" aria-label="Remove special hours" onclick={() => removeException(i)}>Remove</Button>
					</div>
					<div class="flex flex-wrap items-center gap-2">
						{#if ex.intervals.length === 0}
							<span class="text-ink-muted">Closed</span>
							<Button type="button" size="sm" variant="ghost" aria-label="Set special hours" onclick={() => editException(i, { intervals: [{ open: '09:00', close: '17:00' }] })}>Set hours</Button>
						{:else}
							<Input type="time" value={ex.intervals[0]?.open ?? '09:00'} class="w-28 py-1.5" aria-label="Special hours open" oninput={(e) => editExceptionTime(i, 'open', e.currentTarget.value)} />
							<span>–</span>
							<Input type="time" value={ex.intervals[0]?.close ?? '17:00'} class="w-28 py-1.5" aria-label="Special hours close" oninput={(e) => editExceptionTime(i, 'close', e.currentTarget.value)} />
							<Button type="button" size="sm" variant="ghost" aria-label="Mark special hours closed" onclick={() => editException(i, { intervals: [] })}>Mark closed</Button>
						{/if}
					</div>
					<Input value={ex.note} placeholder="Note (for example, public holiday)" class="py-1.5" aria-label="Special hours note" oninput={(e) => editException(i, { note: e.currentTarget.value })} />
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
