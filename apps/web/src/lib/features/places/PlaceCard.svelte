<script lang="ts">
// One row in a place list: sign tile (or photo), name, and one line of facts that help decide.
import { amenities, amenityValueLabel } from '@tercero/shared';
import type { PlaceSummary } from '$lib/api/types.ts';
import { PlaceTile } from '$ui';

/** Lists that don't compute distance/open-now (favorites) pass places without them. */
type Place = Omit<PlaceSummary, 'distanceKm' | 'openNow'> &
	Partial<Pick<PlaceSummary, 'distanceKm' | 'openNow'>>;
let { place, href }: { place: Place; href: string } = $props();

const priceDef = amenities.find((a) => a.key === 'price');
/** At most three facts: the price, then the first "yes" fields marked `quick` in the registry. */
const facts = $derived.by(() => {
	const out: string[] = [];
	const price = priceDef && amenityValueLabel(priceDef, place.attributes.price);
	if (price) out.push(price);
	for (const a of amenities)
		if (out.length < 3 && a.kind === 'bool' && a.quick && place.attributes[a.key] === true)
			out.push(a.label);
	return out;
});
const cover = $derived(place.images[0]);
// A photo that fails to load (storage down) falls back to the sign tile.
let coverBroken = $state(false);
const distance = $derived(
	place.distanceKm == null
		? null
		: place.distanceKm < 1
			? `${Math.round(place.distanceKm * 1000)} m`
			: `${place.distanceKm.toFixed(1)} km`,
);
</script>

<a {href} class="flex min-h-16 items-center gap-3 px-4 py-3 transition hover:bg-surface-muted">
	{#if cover && !coverBroken}
		<img src={cover.url} alt="" class="size-12 shrink-0 rounded-lg object-cover" loading="lazy" onerror={() => (coverBroken = true)} />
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
			{#each facts as fact (fact)}<span>{fact}</span>{/each}
		</span>
		<span class="block truncate text-sm text-ink-muted">{place.category.name}</span>
	</span>
</a>
