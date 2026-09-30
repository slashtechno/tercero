<script lang="ts">
import { amenities } from '@tercero/shared';
import type { PlaceSummary } from '$lib/api/types.ts';
import { Badge, Card, Icon } from '$ui';

/** Lists that don't compute distance/open-now (favorites) pass places without them. */
type Place = Omit<PlaceSummary, 'distanceKm' | 'openNow'> &
	Partial<Pick<PlaceSummary, 'distanceKm' | 'openNow'>>;
let { place, href }: { place: Place; href: string } = $props();
const attrs = $derived(place.attributes);
/** Show the first few "yes" booleans as icons — enough to scan a list. */
const highlights = $derived(
	amenities.filter((a) => a.kind === 'bool' && attrs[a.key] === true).slice(0, 4),
);
const cover = $derived(place.images[0]);
const distance = $derived(
	place.distanceKm == null
		? null
		: place.distanceKm < 1
			? `${Math.round(place.distanceKm * 1000)} m`
			: `${place.distanceKm.toFixed(1)} km`,
);
</script>

<Card {href} class="flex gap-3 p-3">
	<div class="size-20 shrink-0 overflow-hidden rounded-xl bg-surface-muted">
		{#if cover}<img src={cover.url} alt={cover.alt} class="size-full object-cover" loading="lazy" />
		{:else}<div class="flex size-full items-center justify-center text-ink-muted"><Icon name={place.category.icon} class="size-6" /></div>{/if}
	</div>
	<div class="min-w-0 flex-1">
		<div class="flex items-start justify-between gap-2">
			<h3 class="min-w-0 truncate font-medium">{place.name}</h3>
			<span class="shrink-0">
				{#if place.status !== 'PUBLISHED'}<Badge tone="warn">{place.status.toLowerCase()}</Badge>
				{:else if place.openNow === true}<Badge tone="brand">Open</Badge>{/if}
			</span>
		</div>
		<p class="truncate text-sm text-ink-muted">{[place.category.name, distance, place.address].filter(Boolean).join(' · ')}</p>
		<div class="mt-2 flex items-center gap-2 overflow-hidden text-ink-muted">
			{#each highlights as h (h.key)}<span title={h.label}><Icon name={h.icon} /></span>{/each}
			{#each place.tags.slice(0, 2) as t (t.slug)}<Badge>{t.name}</Badge>{/each}
		</div>
	</div>
</Card>
