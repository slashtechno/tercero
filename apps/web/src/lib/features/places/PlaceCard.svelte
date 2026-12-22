<script lang="ts">
// One row in a place list: photo (or category tile), name and distance, whether it is open, and what it has.
// What nobody knows yet is left out: "unknown" on every row would only be noise.
import { quickFacts } from '@tercero/shared';
import type { PlaceSummary } from '$lib/api/types.ts';
import { distanceText } from '$lib/format/distance.ts';
import { Icon, PlaceTile, SafeImage } from '$ui';
import OpeningText from './OpeningText.svelte';

/** Lists that don't compute distance or opening status (favorites) pass places without them. Only staff lists carry the community name. */
type Place = Omit<PlaceSummary, 'distanceKm' | 'opening' | 'community'> &
	Partial<Pick<PlaceSummary, 'distanceKm' | 'opening'>> & {
		community?: { name?: string; slug?: string };
	};
let {
	place,
	href,
	showCommunity = false,
	onhover,
}: {
	place: Place;
	href: string;
	showCommunity?: boolean;
	/** The mouse or keyboard is on this row (true), or left it. The city page marks the matching pin. */
	onhover?: (on: boolean) => void;
} = $props();

/** At most three things it has. */
const facts = $derived(quickFacts.filter((f) => place.attributes[f.key] === true).slice(0, 3));
const cover = $derived(place.images[0]);
// A photo that fails to load (storage down) falls back to the sign tile.
let coverBroken = $state(false);
const distance = $derived(place.distanceKm == null ? null : distanceText(place.distanceKm));
</script>

<a {href} onmouseenter={() => onhover?.(true)} onmouseleave={() => onhover?.(false)} onfocus={() => onhover?.(true)} onblur={() => onhover?.(false)} class="flex min-h-14 items-center gap-3 px-3 py-2.5 transition-colors hover:bg-surface-muted">
	{#if cover && !coverBroken}
		<SafeImage src={cover.url} alt="" class="size-14 shrink-0 rounded-control object-cover" loading="lazy" onfail={() => (coverBroken = true)} />
	{:else}
		<PlaceTile icon={place.category.icon} />
	{/if}
	<span class="min-w-0 flex-1 text-sm">
		<span class="flex items-baseline justify-between gap-3">
			<span class="truncate text-base font-medium">{place.name}</span>
			{#if distance}<span class="shrink-0 tabular-nums text-ink-muted">{distance}</span>{/if}
		</span>
		<span class="block truncate text-ink-muted">
			{#if place.status !== 'PUBLISHED'}<span class="font-medium text-warn">{place.status === 'CLOSED' ? 'Closed for good' : 'Archived'}</span>{' · '}
			{:else if place.opening}<OpeningText opening={place.opening} />{' · '}{/if}{place.category.name}{#if showCommunity && place.community?.name}{' · '}{place.community.name}{/if}
		</span>
		{#if facts.length}
			<span class="mt-0.5 flex flex-wrap gap-x-3 text-ink-muted">
				{#each facts as f (f.key)}<span class="inline-flex items-center gap-1"><Icon name={f.quick ?? 'check'} class="size-3.5 shrink-0" />{f.label}</span>{/each}
			</span>
		{/if}
	</span>
</a>
