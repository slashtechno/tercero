<script lang="ts">
import { goto } from '$app/navigation';
import { page } from '$app/state';
import PlaceCard from '$features/places/PlaceCard.svelte';
import PlaceFilters from '$features/places/PlaceFilters.svelte';
import PlaceMap from '$features/places/PlaceMap.svelte';
import { Button, EmptyState, Icon, PageHeader } from '$ui';

const { data } = $props();

// Filters seed from the URL once; afterwards the URL follows the state (see effect below).
// svelte-ignore state_referenced_locally
let q = $state(data.query.q ?? '');
// svelte-ignore state_referenced_locally
let category = $state(data.query.category ?? '');
// svelte-ignore state_referenced_locally
let amenity = $state<string[]>(data.query.amenity);
let view = $state<'list' | 'map'>('list');

// Push filter state to the URL (debounced for typing); the load function re-fetches.
let timer: ReturnType<typeof setTimeout>;
$effect(() => {
	const params = new URLSearchParams();
	if (q) params.set('q', q);
	if (category) params.set('category', category);
	for (const a of amenity) params.append('amenity', a);
	const next = params.toString();
	if (next === page.url.searchParams.toString()) return;
	clearTimeout(timer);
	timer = setTimeout(
		() => goto(`?${next}`, { keepFocus: true, noScroll: true, replaceState: true }),
		250,
	);
});

const href = (p: { slug: string }) => `/c/${data.community.slug}/p/${p.slug}`;
</script>

<svelte:head><title>{data.community.name} · Tercero</title></svelte:head>

<PageHeader title={data.community.name} subtitle={data.community.description} back="/">
	{#snippet actions()}
		<Button variant="secondary" size="sm" onclick={() => (view = view === 'list' ? 'map' : 'list')}>
			<Icon name={view === 'list' ? 'map' : 'list'} />{view === 'list' ? 'Map' : 'List'}
		</Button>
		<Button size="sm" href="/c/{data.community.slug}/suggest"><Icon name="plus" />Add</Button>
	{/snippet}
</PageHeader>

<PlaceFilters categories={data.categories} bind:q bind:category bind:amenity />

<div class="mt-4">
	{#if view === 'map'}
		<PlaceMap places={data.places} center={{ lat: data.community.lat, lng: data.community.lng }} hrefFor={href} />
	{:else if data.places.length === 0}
		<EmptyState title="No places match" body="Try fewer filters, or add the place you have in mind.">
			<Button href="/c/{data.community.slug}/suggest">Suggest a place</Button>
		</EmptyState>
	{:else}
		<div class="grid gap-3">
			{#each data.places as p (p.id)}<PlaceCard place={p} href={href(p)} />{/each}
		</div>
	{/if}
</div>
