<script lang="ts">
// One row in a place list: sign tile (or photo), name, and one line of facts that help decide.
import { quickFacts } from '@tercero/shared';
import type { PlaceSummary } from '$lib/api/types.ts';
import { distanceText } from '$lib/format/distance.ts';
import { Icon, PlaceTile, SafeImage } from '$ui';

/** Lists that don't compute distance/open-now (favorites) pass places without them. Only staff lists carry the community name. */
type Place = Omit<PlaceSummary, 'distanceKm' | 'openNow' | 'community'> &
	Partial<Pick<PlaceSummary, 'distanceKm' | 'openNow'>> & {
		community?: { name?: string; slug?: string };
	};
let {
	place,
	href,
	showCommunity = false,
}: { place: Place; href: string; showCommunity?: boolean } = $props();

/** At most three things it has. */
const facts = $derived(quickFacts.filter((f) => place.attributes[f.key] === true).slice(0, 3));
const cover = $derived(place.images[0]);
// A photo that fails to load (storage down) falls back to the sign tile.
let coverBroken = $state(false);
const distance = $derived(place.distanceKm == null ? null : distanceText(place.distanceKm));
</script>

<a {href} class="flex min-h-16 items-center gap-3 px-4 py-3 transition hover:bg-surface-muted">
	{#if cover && !coverBroken}
		<SafeImage src={cover.url} alt="" class="size-12 shrink-0 rounded-lg object-cover" loading="lazy" onfail={() => (coverBroken = true)} />
	{:else}
		<PlaceTile category={place.category} />
	{/if}
	<span class="min-w-0 flex-1">
		<span class="flex items-baseline justify-between gap-3">
			<span class="truncate font-semibold">{place.name}</span>
			{#if distance}<span class="shrink-0 text-sm tabular-nums text-ink-muted">{distance}</span>{/if}
		</span>
		<span class="flex flex-wrap gap-x-3 text-sm text-ink-muted">
			{#if place.status !== 'PUBLISHED'}
				<span class="font-medium text-warn">{place.status === 'CLOSED' ? 'Reported closed' : 'Hidden'}</span>
			{:else if place.openNow === true}
				<span class="font-medium text-open">Open</span>
			{:else if place.openNow === false}
				<span>Closed</span>
			{/if}
			{#each facts as f (f.key)}<span class="inline-flex items-center gap-1"><Icon name={f.quick ?? 'check'} class="size-3.5 shrink-0" />{f.label}</span>{/each}
		</span>
		<span class="block truncate text-sm text-ink-muted">{place.category.name}{#if showCommunity && place.community?.name}{' · '}{place.community.name}{/if}</span>
	</span>
</a>
