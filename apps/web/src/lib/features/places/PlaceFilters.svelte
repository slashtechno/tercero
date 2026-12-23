<script lang="ts">
// The Filters button beside the search, and the sheet it opens. `offer` holds only filters that match some place in
// this city, so no choice leads to an empty list by itself. The page keeps the state in the URL.
import { type CategorySlug, categoryOf, quickFacts } from '@tercero/shared';
import type { FilterOptions } from '$lib/api/types.ts';
import { plural } from '$lib/format/text.ts';
import { Button, Chip, Icon, Sheet } from '$ui';

let {
	offer,
	category = $bindable(''),
	has = $bindable<string[]>([]),
	openNow = $bindable(false),
	matching,
	class: cls = '',
}: {
	offer: FilterOptions;
	category?: CategorySlug | '';
	/** Keys of the facts a place must have. */
	has?: string[];
	openNow?: boolean;
	/** How many places match now, for the button that closes the sheet. */
	matching: number;
	class?: string;
} = $props();

const toggle = (key: string) => {
	has = has.includes(key) ? has.filter((k) => k !== key) : [...has, key];
};
const pick = (slug: CategorySlug) => (category = category === slug ? '' : slug);
// A filter that is on stays on screen even when nothing here matches it (an old link), so it can be turned off.
const facts = $derived(
	quickFacts.filter((f) => offer.facts.includes(f.key) || has.includes(f.key)),
);
const mustHave = $derived(facts.length > 0 || offer.hours || openNow);
// One category is no choice.
const kinds = $derived(offer.categories.length > 1 || !!category);
const count = $derived(has.length + Number(openNow) + Number(!!category));
const clear = () => {
	has = [];
	openNow = false;
	category = '';
};
let open = $state(false);
</script>

{#if mustHave || kinds}
	<Button variant={count ? 'primary' : 'secondary'} class="shrink-0 {cls}" aria-haspopup="dialog" onclick={() => (open = true)}><Icon name="filter" />Filters{#if count}<span class="tabular-nums">({count})</span>{/if}</Button>
{/if}

<Sheet bind:open title="Filters">
	<div class="space-y-5">
		{#if mustHave}
			<section class="space-y-2">
				<h3 class="text-sm font-medium">Must have</h3>
				<div class="flex flex-wrap gap-2">
					{#if offer.hours || openNow}<Chip active={openNow} onclick={() => (openNow = !openNow)}>Open now</Chip>{/if}
					{#each facts as f (f.key)}<Chip active={has.includes(f.key)} onclick={() => toggle(f.key)}>{#if f.quick}<Icon name={f.quick} class="size-4" />{/if}{f.label}</Chip>{/each}
				</div>
				<p class="text-xs text-ink-muted">Shows only places known to have these.</p>
			</section>
		{/if}
		{#if kinds}
			<section class="space-y-2">
				<h3 class="text-sm font-medium">Kind of place</h3>
				<div class="flex flex-wrap gap-2">
					{#each offer.categories as slug (slug)}<Chip active={category === slug} onclick={() => pick(slug)}><span class="size-2.5 rounded-full" style="background:{categoryOf(slug).color}"></span>{categoryOf(slug).name}</Chip>{/each}
				</div>
			</section>
		{/if}
	</div>
	{#snippet footer()}
		<Button variant="ghost" onclick={clear} disabled={count === 0}>Clear all</Button>
		<Button class="flex-1" onclick={() => (open = false)}>{matching ? `Show ${plural(matching, 'place')}` : 'No places match'}</Button>
	{/snippet}
</Sheet>
