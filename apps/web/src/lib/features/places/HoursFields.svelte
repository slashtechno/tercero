<script lang="ts">
// Weekly hours editor. `null` = unknown (different from "closed every day").
import {
	type HoursInterval,
	type Weekday,
	type WeeklyHours,
	weekdayLabels,
	weekdays,
} from '@tercero/shared';
import { Button, Input } from '$ui';

let { value = $bindable<WeeklyHours | null>(null) }: { value?: WeeklyHours | null } = $props();

const empty = (): WeeklyHours =>
	Object.fromEntries(weekdays.map((d) => [d, [{ open: '09:00', close: '17:00' }]])) as WeeklyHours;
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
</script>

<fieldset class="space-y-2">
	<legend class="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">Opening hours</legend>
	{#if !value}
		<p class="text-sm text-ink-muted">Unknown.</p>
		<Button type="button" size="sm" variant="secondary" onclick={() => (value = empty())}>Add hours</Button>
	{:else}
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
			<Button type="button" size="sm" variant="ghost" onclick={() => (value = null)}>Mark unknown</Button>
		</div>
	{/if}
</fieldset>
