<script lang="ts">
import {
	formatException,
	groupHours,
	localTime,
	upcomingExceptions,
	type WeeklyHours,
} from '@tercero/shared';
import { Badge, Card, Icon, TextLink } from '$ui';

let {
	hours,
	timezone,
	openNow,
	suggestHref,
}: {
	hours: WeeklyHours | null;
	timezone: string;
	openNow: boolean | null;
	suggestHref: string;
} = $props();
const today = $derived(localTime(new Date(), timezone).day);
const exceptions = $derived(
	hours ? upcomingExceptions(hours, localTime(new Date(), timezone).date) : [],
);
</script>

<Card padding="p-3" class="text-sm">
	<div class="mb-2 flex items-center gap-2">
		<Icon name="clock" />
		<span class="font-medium">Hours</span>
		{#if openNow === true}<Badge tone="brand">Open now</Badge>{:else if openNow === false}<Badge>Closed now</Badge>{/if}
	</div>
	{#if !hours}
		<p class="text-ink-muted">Unknown. Know them? <TextLink href={suggestHref}>Suggest an update</TextLink>.</p>
	{:else}
		<dl class="grid grid-cols-[5.5rem_1fr] gap-y-0.5">
			{#each groupHours(hours) as row (row.label)}
				{@const isToday = row.days.includes(today)}
				<dt class={isToday ? 'font-medium' : 'text-ink-muted'}>{row.label}</dt>
				<dd class={isToday ? 'font-medium' : ''}>{row.text}</dd>
			{/each}
		</dl>
		{#if exceptions.length}
			<div class="mt-2 border-t border-line pt-2">
				<p class="mb-1 font-medium">Special hours</p>
				<ul class="space-y-0.5">
					{#each exceptions as e, i (i)}
						<li>
							{formatException(e)}
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	{/if}
</Card>
