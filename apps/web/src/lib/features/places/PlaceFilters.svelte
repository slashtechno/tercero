<script lang="ts">
// Search, one row of categories, and a Filters sheet for everything else. The page keeps the state in the URL.
import { amenities } from '@tercero/shared';
import { Dialog } from 'bits-ui';
import type { Category } from '$lib/api/types.ts';
import { Button, Chip, Icon, Input, Segmented } from '$ui';

let {
	categories,
	category = $bindable(''),
	q = $bindable(''),
	amenity = $bindable<string[]>([]),
	openNow = $bindable(false),
	nearest = false,
	locating = false,
	onnearest,
}: {
	categories: Category[];
	category?: string;
	q?: string;
	amenity?: string[];
	openNow?: boolean;
	nearest?: boolean;
	locating?: boolean;
	onnearest: () => void;
} = $props();

const quick = amenities.filter((a) => a.kind === 'bool' && a.quick);
const toggle = (key: string, value: string | boolean = true) => {
	const v = `${key}=${value}`;
	amenity = amenity.includes(v) ? amenity.filter((a) => a !== v) : [...amenity, v];
};
const count = $derived(amenity.length + (openNow ? 1 : 0) + (nearest ? 1 : 0));
const clear = () => {
	amenity = [];
	openNow = false;
	if (nearest) onnearest();
};
let sheetOpen = $state(false);
</script>

<div class="flex gap-2">
	<Input type="search" placeholder="Search places" aria-label="Search places" bind:value={q} class="flex-1" />
	<button
		type="button"
		onclick={() => (sheetOpen = true)}
		class="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-medium"
	>
		<Icon name="filter" class="size-4" />Filters{#if count}<span class="rounded-full bg-brand px-1.5 text-xs text-white">{count}</span>{/if}
	</button>
</div>

<div class="mt-3">
	<Segmented variant="underline" label="Category" value={category} onchange={(v) => (category = v)} options={[{ value: '', label: 'All' }, ...categories.map((c) => ({ value: c.slug, label: c.name }))]} />
</div>

<Dialog.Root bind:open={sheetOpen}>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-50 bg-ink/40" />
		<Dialog.Content class="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-2xl rounded-t-2xl bg-surface outline-none md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:rounded-2xl">
			<Dialog.Title class="sr-only">Filters</Dialog.Title>
	<div class="space-y-4 p-4 safe-bottom">
		<div class="flex flex-wrap gap-2">
			<Chip active={openNow} onclick={() => (openNow = !openNow)}>Open now</Chip>
			<Chip active={amenity.includes('price=free')} onclick={() => toggle('price', 'free')}>Free</Chip>
			<Chip active={nearest} disabled={locating} onclick={onnearest}>Nearest first</Chip>
			{#each quick as a (a.key)}
				<Chip active={amenity.includes(`${a.key}=true`)} onclick={() => toggle(a.key)}>{a.label}</Chip>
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
