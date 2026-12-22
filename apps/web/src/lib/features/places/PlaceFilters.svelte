<script lang="ts">
// The filter row: Filters (everything), Open now, and the categories. `offer` holds only filters that match a place in
// this city, so no choice leads to an empty list by itself. The page keeps the state in the URL.
import { quickFacts } from '@tercero/shared';
import type { FilterOptions } from '$lib/api/types.ts';
import { plural } from '$lib/format/text.ts';
import { Button, Chip, Icon, ScrollRow, Sheet } from '$ui';

let {
	offer,
	category = $bindable(''),
	has = $bindable<string[]>([]),
	openNow = $bindable(false),
	nearest = false,
	locating = false,
	onnearest,
	matching,
	fade,
}: {
	offer: FilterOptions;
	category?: string;
	/** Keys of the facts a place must have. */
	has?: string[];
	openNow?: boolean;
	nearest?: boolean;
	locating?: boolean;
	onnearest: () => void;
	/** How many places match now, for the button that closes the sheet. */
	matching: number;
	/** Edge-fade colour of the row (see ScrollRow). */
	fade?: string;
} = $props();

const toggle = (key: string) => {
	has = has.includes(key) ? has.filter((k) => k !== key) : [...has, key];
};
const pick = (slug: string) => (category = category === slug ? '' : slug);
// A filter that is on stays on screen even when nothing here matches it (an old link), so it can be turned off.
const facts = $derived(
	quickFacts.filter((f) => offer.facts.includes(f.key) || has.includes(f.key)),
);
const count = $derived(has.length + Number(openNow) + Number(nearest) + Number(!!category));
const clear = () => {
	has = [];
	openNow = false;
	category = '';
	if (nearest) onnearest();
};
let open = $state(false);
</script>

{#snippet openChip()}{#if offer.hours || openNow}<Chip active={openNow} onclick={() => (openNow = !openNow)}>Open now</Chip>{/if}{/snippet}
{#snippet categoryChips()}
	<!-- One category is no choice. -->
	{#if offer.categories.length > 1 || category}
		{#each offer.categories as c (c.slug)}<Chip active={category === c.slug} onclick={() => pick(c.slug)}>{c.name}</Chip>{/each}
	{/if}
{/snippet}

<ScrollRow bleed {fade}>
	<div class="flex gap-2 py-1">
		<Chip active={count > 0} opens onclick={() => (open = true)}><Icon name="filter" class="size-4" />Filters{#if count}<span class="tabular-nums">({count})</span>{/if}</Chip>
		{@render openChip()}
		{@render categoryChips()}
	</div>
</ScrollRow>

<Sheet bind:open title="Filters">
	<div class="space-y-5">
		<section class="space-y-2">
			<h3 class="text-sm font-medium">Show first</h3>
			<div class="flex flex-wrap gap-2"><Chip active={nearest} disabled={locating} onclick={onnearest}>Nearest to me</Chip></div>
		</section>
		{#if facts.length || offer.hours}
			<section class="space-y-2">
				<h3 class="text-sm font-medium">Must have</h3>
				<div class="flex flex-wrap gap-2">
					{@render openChip()}
					{#each facts as f (f.key)}<Chip active={has.includes(f.key)} onclick={() => toggle(f.key)}>{#if f.quick}<Icon name={f.quick} class="size-4" />{/if}{f.label}</Chip>{/each}
				</div>
			</section>
		{/if}
		{#if offer.categories.length > 1 || category}
			<section class="space-y-2">
				<h3 class="text-sm font-medium">Kind of place</h3>
				<div class="flex flex-wrap gap-2">{@render categoryChips()}</div>
			</section>
		{/if}
		<p class="text-xs text-ink-muted">Places we don't have the answer for are left out.</p>
	</div>
	{#snippet footer()}
		<Button variant="ghost" onclick={clear} disabled={count === 0}>Clear all</Button>
		<Button class="flex-1" onclick={() => (open = false)}>Show {plural(matching, 'place')}</Button>
	{/snippet}
</Sheet>
