<script lang="ts">
// Search box and filter chips; the page keeps their state in the URL so links are shareable.
import { amenities } from '@tercero/shared';
import type { Category } from '$lib/api/types.ts';
import { Chip, Input } from '$ui';

let {
	categories,
	category = $bindable(''),
	q = $bindable(''),
	amenity = $bindable<string[]>([]),
	openNow = $bindable(false),
}: {
	categories: Category[];
	category?: string;
	q?: string;
	amenity?: string[];
	openNow?: boolean;
} = $props();

const boolAmenities = amenities.filter((a) => a.kind === 'bool' && !a.requires);
const toggle = (key: string, value: string | boolean = true) => {
	const v = `${key}=${value}`;
	amenity = amenity.includes(v) ? amenity.filter((a) => a !== v) : [...amenity, v];
};
</script>

<div class="space-y-3">
	<Input type="search" placeholder="Search places" aria-label="Search places" bind:value={q} />
	<div class="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
		<Chip active={category === ''} onclick={() => (category = '')}>All</Chip>
		{#each categories as c (c.slug)}
			<Chip active={category === c.slug} onclick={() => (category = category === c.slug ? '' : c.slug)}>{c.name}</Chip>
		{/each}
	</div>
	<div class="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
		<Chip active={openNow} onclick={() => (openNow = !openNow)}>Open now</Chip>
		<Chip active={amenity.includes('price=free')} onclick={() => toggle('price', 'free')}>Free</Chip>
		{#each boolAmenities as a (a.key)}
			<Chip active={amenity.includes(`${a.key}=true`)} onclick={() => toggle(a.key)}>{a.label}</Chip>
		{/each}
	</div>
</div>
