<script lang="ts">
// Search, one row of categories, and a Filters sheet for everything else. The page keeps the state in the URL.
import { amenities } from '@tercero/shared';
import type { Category } from '$lib/api/types.ts';
import { Button, Chip, Icon, Input } from '$ui';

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
let sheet = $state<HTMLDialogElement>();
</script>

<div class="flex gap-2">
	<Input type="search" placeholder="Search places" aria-label="Search places" bind:value={q} class="flex-1" />
	<button
		type="button"
		onclick={() => sheet?.showModal()}
		class="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-medium"
	>
		<Icon name="filter" class="size-4" />Filters{#if count}<span class="rounded-full bg-brand px-1.5 text-xs text-white">{count}</span>{/if}
	</button>
</div>

<div class="no-scrollbar -mx-4 mt-3 flex gap-1 overflow-x-auto px-4" role="group" aria-label="Category">
	{#each [{ slug: '', name: 'All' }, ...categories] as c (c.slug)}
		<button
			type="button"
			aria-pressed={category === c.slug}
			onclick={() => (category = c.slug)}
			class="min-h-11 shrink-0 border-b-2 px-3 text-sm {category === c.slug ? 'border-brand font-semibold text-ink' : 'border-transparent text-ink-muted'}"
		>{c.name}</button>
	{/each}
</div>

<dialog
	bind:this={sheet}
	aria-label="Filters"
	onclick={(e) => e.target === sheet && sheet?.close()}
	class="m-0 mt-auto w-full max-w-2xl rounded-t-2xl bg-surface p-0 backdrop:bg-ink/40 md:mx-auto md:mb-auto md:rounded-2xl"
>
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
			<Button onclick={() => sheet?.close()}>Show places</Button>
		</div>
	</div>
</dialog>
