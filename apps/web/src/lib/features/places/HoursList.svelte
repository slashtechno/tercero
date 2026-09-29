<script lang="ts">
import {
	formatIntervals,
	localTime,
	type WeeklyHours,
	weekdayLabels,
	weekdays,
} from '@tercero/shared';
import { Badge, Icon } from '$ui';

let {
	hours,
	timezone,
	openNow,
}: { hours: WeeklyHours | null; timezone: string; openNow: boolean | null } = $props();
const today = $derived(localTime(new Date(), timezone).day);
</script>

<section class="rounded-card border border-line bg-surface p-3 text-sm">
	<div class="mb-2 flex items-center gap-2">
		<Icon name="clock" />
		<span class="font-medium">Hours</span>
		{#if openNow === true}<Badge tone="brand">Open now</Badge>{:else if openNow === false}<Badge>Closed now</Badge>{/if}
	</div>
	{#if !hours}
		<p class="text-ink-muted">Unknown. Know them? Suggest an update.</p>
	{:else}
		<dl class="grid grid-cols-[3rem_1fr] gap-y-0.5">
			{#each weekdays as d (d)}
				<dt class={d === today ? 'font-medium' : 'text-ink-muted'}>{weekdayLabels[d]}</dt>
				<dd class={d === today ? 'font-medium' : ''}>{formatIntervals(hours[d])}</dd>
			{/each}
		</dl>
	{/if}
</section>
