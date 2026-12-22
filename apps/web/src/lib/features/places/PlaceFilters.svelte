<script lang="ts">
// Search, one row of categories (the caller passes only those with places), and a Filters sheet for everything else. The page keeps the state in the URL.
import { quickFacts } from '@tercero/shared';
import { Dialog } from 'bits-ui';
import type { Snippet } from 'svelte';
import type { Category } from '$lib/api/types.ts';
import { Button, Chip, categoryColor, IconButton, Input, Segmented } from '$ui';

let {
	categories,
	category = $bindable(''),
	q = $bindable(''),
	has = $bindable<string[]>([]),
	openNow = $bindable(false),
	nearest = false,
	locating = false,
	onnearest,
	trailing,
}: {
	categories: Pick<Category, 'slug' | 'name'>[];
	category?: string;
	q?: string;
	/** Keys of the facts a place must have. */
	has?: string[];
	openNow?: boolean;
	nearest?: boolean;
	locating?: boolean;
	onnearest: () => void;
	/** Extra controls after the Filters button (the page puts the map/list switch here). */
	trailing?: Snippet;
} = $props();

const toggle = (key: string) => {
	has = has.includes(key) ? has.filter((k) => k !== key) : [...has, key];
};
const count = $derived(has.length + (openNow ? 1 : 0) + (nearest ? 1 : 0));
const clear = () => {
	has = [];
	openNow = false;
	if (nearest) onnearest();
};
let sheetOpen = $state(false);
</script>

<div class="flex gap-2">
	<Input type="search" placeholder="Search places" aria-label="Search places" bind:value={q} class="flex-1 rounded-full px-4 shadow-md" />
	<IconButton icon="filter" label="Filters" badge={count} onclick={() => (sheetOpen = true)} />
	{@render trailing?.()}
</div>

<!-- One category (or none) is no choice, so the row only appears when there is something to pick. -->
{#if categories.length > 1 || category}
<div class="mt-2">
	<Segmented variant="chips" fade="from-transparent lg:from-canvas" label="Category" value={category} onchange={(v) => (category = v)} options={[{ value: '', label: 'All' }, ...categories.map((c) => ({ value: c.slug, label: c.name, dot: categoryColor(c.slug) }))]} />
</div>
{/if}

<Dialog.Root bind:open={sheetOpen}>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-50 bg-ink/40" />
		<Dialog.Content class="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-2xl rounded-t-2xl bg-surface outline-none md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:rounded-2xl">
			<Dialog.Title class="sr-only">Filters</Dialog.Title>
	<div class="space-y-4 p-4 safe-bottom">
		<div class="flex flex-wrap gap-2">
			<Chip active={openNow} onclick={() => (openNow = !openNow)}>Open now</Chip>
			<Chip active={nearest} disabled={locating} onclick={onnearest}>Nearest first</Chip>
			{#each quickFacts as f (f.key)}
				<Chip active={has.includes(f.key)} onclick={() => toggle(f.key)}>{f.label}</Chip>
			{/each}
		</div>
		<div class="flex gap-2">
			<Button variant="secondary" onclick={clear} disabled={count === 0}>Clear all</Button>
			<Button onclick={() => (sheetOpen = false)}>Show places</Button>
		</div>
	</div>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
