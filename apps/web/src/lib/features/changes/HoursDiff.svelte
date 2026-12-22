<script lang="ts">
// Opening hours, day by day. Days in a row that have the same old and the same new hours share a line.
import {
	formatException,
	formatIntervals,
	type WeeklyHours,
	weekdayLabels,
	weekdays,
} from '@tercero/shared';
import ValueDiff from './ValueDiff.svelte';

let { before, after }: { before?: WeeklyHours | null; after: WeeklyHours | null } = $props();

type Row = { first: string; last: string; was: string | null; is: string | null };
const rows = $derived.by(() => {
	const all: Row[] = [];
	for (const day of weekdays) {
		const was = before ? formatIntervals(before[day]) : null;
		const is = after ? formatIntervals(after[day]) : null;
		const label = weekdayLabels[day];
		const run = all.at(-1);
		if (run && run.was === was && run.is === is) run.last = label;
		else all.push({ first: label, last: label, was, is });
	}
	return all;
});
const special = (hours?: WeeklyHours | null) => (hours?.exceptions ?? []).map(formatException);
const removed = $derived(special(before).filter((line) => !special(after).includes(line)));
const added = $derived(special(after).filter((line) => !special(before).includes(line)));
</script>

{#if !after}<ValueDiff before="Hours known" after="Unknown" />
{:else}
	<table class="w-full">
		<tbody>
			{#each rows as r (r.first)}
				<tr class="align-top">
					<th scope="row" class="w-20 py-0.5 pr-3 text-left font-normal text-ink-muted">{r.first === r.last ? r.first : `${r.first}–${r.last}`}</th>
					<td class="py-0.5">{#if r.was === r.is}<span class="text-ink-muted">{r.is}</span>{:else}<ValueDiff before={before === undefined ? undefined : r.was} after={r.is} />{/if}</td>
				</tr>
			{/each}
		</tbody>
	</table>
	{#if removed.length || added.length}
		<div class="mt-1 flex flex-col items-start gap-1">
			{#each removed as line (line)}<del class="diff-del">{line}</del>{/each}
			{#each added as line (line)}<ins class={before === undefined ? 'no-underline' : 'diff-ins'}>{line}</ins>{/each}
		</div>
	{/if}
{/if}
