<script lang="ts">
// Opening hours editor. `null` = unknown (different from "closed every day").
// The week is edited as rows ("Mon–Fri 09:00–17:00"); a day in no row is closed. Special dates sit below it.
import {
	closedDays,
	defaultInterval,
	defaultRows,
	fromRows,
	type HoursException,
	type HoursRow,
	localTime,
	toggleDay,
	toRows,
	type WeeklyHours,
	weekdayLabels,
	weekdays,
} from '@tercero/shared';
import { plural } from '$lib/format/text.ts';
import { Button, Chip, Input, Section, Sections, Segmented } from '$ui';
import IntervalsEditor from './IntervalsEditor.svelte';

const hoursChoices = [
	{ value: '', label: 'Unknown' },
	{ value: 'set', label: 'Set hours' },
];
/** Matches the schema's limit of special dates. */
const MAX_EXCEPTIONS = 40;

// Dates are the community's, so "today" is too (an editor in another zone would otherwise be a day off).
let {
	value = $bindable<WeeklyHours | null>(null),
	timezone,
}: { value?: WeeklyHours | null; timezone: string } = $props();

// The rows are edited here and written back to `value` after every change. Special dates stay in `value`.
// svelte-ignore state_referenced_locally
let rows = $state<HoursRow[]>(value ? toRows(value) : []);
const commit = () => (value = fromRows(rows, value?.exceptions ?? []));
const closed = $derived(closedDays(rows));
const rowLabel = (r: HoursRow) =>
	r.days.length ? r.days.map((d) => weekdayLabels[d]).join(', ') : 'new row';

// Switching to Unknown keeps what was entered, so a mis-tap on the switch loses nothing.
let stashed: { rows: HoursRow[]; exceptions: HoursException[] } | null = null;
function setKnown(choice: string) {
	if (choice === 'set' && !value) {
		rows = stashed?.rows ?? defaultRows();
		value = fromRows(rows, stashed?.exceptions ?? []);
	} else if (choice === '' && value) {
		stashed = { rows, exceptions: value.exceptions };
		value = null;
	}
}

const addRow = () => {
	rows = [...rows, { days: closed, intervals: [{ ...defaultInterval }] }];
	commit();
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
				{#each rows as row, i (i)}
					<div class="space-y-2 rounded-xl border border-line p-2 text-sm">
						<div class="flex flex-wrap gap-1" role="group" aria-label="Days for this row">
							{#each weekdays as d (d)}
								<Chip active={row.days.includes(d)} onclick={() => { rows = toggleDay(rows, i, d); commit(); }}>{weekdayLabels[d]}</Chip>
							{/each}
						</div>
						<div class="flex flex-wrap items-center gap-2">
							<IntervalsEditor intervals={row.intervals} label={rowLabel(row)} closable={false} onchange={(v) => { rows[i] = { ...row, intervals: v }; commit(); }} />
						</div>
						<Button type="button" size="sm" variant="ghost" aria-label="Remove hours for {rowLabel(row)}" onclick={() => { rows = rows.filter((_, j) => j !== i); commit(); }}>Remove row</Button>
					</div>
				{/each}
				<p class="text-sm text-ink-muted">{closed.length ? `Closed: ${closed.map((d) => weekdayLabels[d]).join(', ')}` : 'Open every day'}</p>
				{#if closed.length}
					<Button type="button" size="sm" variant="secondary" onclick={addRow}>Add hours for other days</Button>
				{/if}
				<p class="text-xs text-ink-muted">A closing time before the opening time runs past midnight.</p>
				<Section title="Special hours and holidays" status={value.exceptions.length ? plural(value.exceptions.length, 'date') : 'Optional'} open={value.exceptions.length > 0}>
					<div class="space-y-2">
						{#each value.exceptions as ex, i (i)}
							<div class="space-y-2 rounded-xl border border-line p-2 text-sm">
								<div class="flex flex-wrap items-center gap-2">
									<Input type="date" value={ex.from} min={todayYmd()} class="w-40 py-1.5" aria-label="First date of special hours" oninput={(e) => editException(i, { from: e.currentTarget.value, to: ex.to < e.currentTarget.value ? e.currentTarget.value : ex.to })} />
									<span>–</span>
									<Input type="date" value={ex.to} min={ex.from} class="w-40 py-1.5" aria-label="Last date of special hours" oninput={(e) => editException(i, { to: e.currentTarget.value })} />
									<Button type="button" size="sm" variant="ghost" aria-label="Remove special hours {ex.from}" onclick={() => removeException(i)}>Remove</Button>
								</div>
								<div class="flex flex-wrap items-center gap-2">
									<IntervalsEditor intervals={ex.intervals} label="special hours {ex.from}" onchange={(v) => editException(i, { intervals: v })} />
								</div>
								<Input value={ex.note} placeholder="Note (for example, public holiday)" class="py-1.5" aria-label="Special hours note {ex.from}" maxlength={100} oninput={(e) => editException(i, { note: e.currentTarget.value })} />
							</div>
						{/each}
						<p class="text-xs text-ink-muted">Special hours replace the weekly hours on these dates. If dates overlap, the one lower in the list wins.</p>
						{#if value.exceptions.length < MAX_EXCEPTIONS}
							<Button type="button" size="sm" variant="secondary" onclick={addException}>Add special hours</Button>
						{/if}
					</div>
				</Section>
			{/if}
		</div>
	</Section>
</Sections>
