<script lang="ts">
// The opening periods of one weekday or one special date: closed, or one or more "open – close" pairs.
// Every period is editable, so changing one time never drops another.
import { defaultInterval, type HoursInterval } from '@tercero/shared';
import { Button, Input } from '$ui';

let {
	intervals,
	label,
	onchange,
}: {
	intervals: HoursInterval[];
	/** Names the row for screen readers, e.g. "Mon" or "special hours". */
	label: string;
	onchange: (intervals: HoursInterval[]) => void;
} = $props();

const edit = (i: number, key: 'open' | 'close', v: string) =>
	onchange(intervals.map((it, j) => (j === i ? { ...it, [key]: v } : it)));
</script>

{#if intervals.length === 0}
	<span class="text-ink-muted">Closed</span>
	<Button type="button" size="sm" variant="ghost" aria-label="Set {label} hours" onclick={() => onchange([{ ...defaultInterval }])}>Set hours</Button>
{:else}
	{#each intervals as it, i (i)}
		<Input type="time" value={it.open} class="w-28 py-1.5" aria-label="{label} opens" oninput={(e) => edit(i, 'open', e.currentTarget.value)} />
		<span>–</span>
		<Input type="time" value={it.close} class="w-28 py-1.5" aria-label="{label} closes" oninput={(e) => edit(i, 'close', e.currentTarget.value)} />
		{#if intervals.length > 1}
			<Button type="button" size="sm" variant="ghost" aria-label="Remove this {label} period" onclick={() => onchange(intervals.filter((_, j) => j !== i))}>Remove</Button>
		{/if}
	{/each}
	<Button type="button" size="sm" variant="ghost" aria-label="Mark {label} closed" onclick={() => onchange([])}>Mark closed</Button>
{/if}
