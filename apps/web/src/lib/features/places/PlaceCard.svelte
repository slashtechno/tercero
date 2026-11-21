<script lang="ts">
// One row in a place list: sign tile (or photo), name, and one line of facts that help decide.
import { amenities, amenityValueLabel } from '@tercero/shared';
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

const priceDef = amenities.find((a) => a.key === 'price');
/** At most three facts, with the same icons as the place page: the price, then the first "yes" fields marked `quick`. */
const facts = $derived.by(() => {
	const out: { label: string; icon: string }[] = [];
	const price = priceDef && amenityValueLabel(priceDef, place.attributes.price);
	if (priceDef && price) out.push({ label: price, icon: priceDef.icon });
	for (const a of amenities)
		if (out.length < 3 && a.kind === 'bool' && a.quick && place.attributes[a.key] === true)
			out.push({ label: a.label, icon: a.icon });
	return out;
});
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
			{#each facts as fact (fact.label)}<span class="inline-flex items-center gap-1"><Icon name={fact.icon} class="size-3.5 shrink-0" />{fact.label}</span>{/each}
		</span>
		<span class="block truncate text-sm text-ink-muted">{place.category.name}{#if showCommunity && place.community?.name} · {place.community.name}{/if}</span>
	</span>
</a>
