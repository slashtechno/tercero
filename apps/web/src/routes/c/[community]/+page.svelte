<script lang="ts">
import { brand } from '@tercero/shared';
import { goto } from '$app/navigation';
import { navigating, page } from '$app/state';
import PlaceCard from '$features/places/PlaceCard.svelte';
import PlaceFilters from '$features/places/PlaceFilters.svelte';
import PlaceMap from '$features/places/PlaceMap.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { PlaceSummary } from '$lib/api/types.ts';
import { currentPosition } from '$lib/platform';
import { Button, EmptyState, Icon, LoadMore, PageHeader, toasts } from '$ui';

const { data } = $props();

// Filter state mirrors the URL: typing updates the URL (debounced), and outside URL changes (nav tab,
// back/forward) re-seed the filters. The load function refetches on every URL change.
const fromUrl = (s: URLSearchParams) => ({
	q: s.get('q') ?? '',
	category: s.get('category') ?? '',
	amenity: s.getAll('amenity'),
	openNow: s.get('openNow') === 'true',
	near: s.get('near') ?? '',
});
let f = $state(fromUrl(page.url.searchParams));
let synced = page.url.searchParams.toString();
$effect(() => {
	const current = page.url.searchParams.toString();
	if (current === synced) return;
	synced = current;
	f = fromUrl(page.url.searchParams);
});
$effect(() => {
	const params = new URLSearchParams();
	if (f.q) params.set('q', f.q);
	if (f.category) params.set('category', f.category);
	for (const a of f.amenity) params.append('amenity', a);
	if (f.openNow) params.set('openNow', 'true');
	if (f.near) params.set('near', f.near);
	const next = params.toString();
	if (next === synced) return;
	const timer = setTimeout(() => {
		synced = next;
		goto(`?${next}`, { keepFocus: true, noScroll: true, replaceState: true });
	}, 250);
	return () => clearTimeout(timer);
});
const refreshing = $derived(navigating.to?.url.pathname === page.url.pathname);

// The load function fetches the first page for the current URL; "Show more" appends with the same query.
// svelte-ignore state_referenced_locally
const list = new Paged<PlaceSummary>(
	(cursor) =>
		unwrap(
			api.public.communities[':communitySlug'].places.$get({
				param: { communitySlug: data.community.slug },
				query: { ...data.query, cursor },
			}),
		),
	{ items: data.places, nextCursor: data.nextCursor },
);
$effect(() => list.set({ items: data.places, nextCursor: data.nextCursor }));

let locating = $state(false);
async function toggleNearest() {
	if (f.near) {
		f.near = '';
		return;
	}
	locating = true;
	try {
		const p = await currentPosition();
		f.near = `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`;
	} catch (err) {
		toasts.push('error', err instanceof Error ? err.message : 'Location unavailable');
	} finally {
		locating = false;
	}
}

let view = $state<'list' | 'map'>('list');
const href = (p: { slug: string }) => `/c/${data.community.slug}/p/${p.slug}`;
</script>

<svelte:head>
	<title>{data.community.name} · {brand.name}</title>
	<meta name="description" content={data.community.description || `Third spaces in ${data.community.name}, curated by the community.`} />
</svelte:head>

<PageHeader title={data.community.name} subtitle={data.community.description} back="/explore">
	{#snippet actions()}
		<Button size="sm" variant="secondary" href="/c/{data.community.slug}/suggest"><Icon name="plus" />Add a place</Button>
	{/snippet}
</PageHeader>

<PlaceFilters
	categories={data.categories}
	bind:q={f.q}
	bind:category={f.category}
	bind:amenity={f.amenity}
	bind:openNow={f.openNow}
	nearest={!!f.near}
	{locating}
	onnearest={toggleNearest}
/>

<div class="mt-4 flex items-center justify-between">
	<p class="text-sm text-ink-muted" aria-live="polite">
		{list.items.length}{list.hasMore ? '+' : ''} {list.items.length === 1 ? 'place' : 'places'}
	</p>
	<div class="inline-flex rounded-lg border border-line bg-surface p-0.5" role="group" aria-label="View">
		{#each [{ id: 'list', label: 'List', icon: 'list' }, { id: 'map', label: 'Map', icon: 'map' }] as v (v.id)}
			<button
				type="button"
				aria-pressed={view === v.id}
				onclick={() => (view = v.id as 'list' | 'map')}
				class="inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-sm {view === v.id ? 'bg-ink text-white' : 'text-ink-muted'}"
			><Icon name={v.icon} class="size-4" />{v.label}</button>
		{/each}
	</div>
</div>

<div class="mt-3 transition-opacity {refreshing ? 'opacity-60' : ''}" aria-busy={refreshing}>
	{#if list.items.length === 0}
		<EmptyState title="No places match" body="Remove a filter, or add the place you have in mind.">
			<Button href="/c/{data.community.slug}/suggest">Add a place</Button>
		</EmptyState>
	{:else if view === 'map'}
		<PlaceMap places={list.items} center={{ lat: data.community.lat, lng: data.community.lng }} hrefFor={href} />
	{:else}
		<div class="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
			{#each list.items as p (p.id)}<PlaceCard place={p} href={href(p)} />{/each}
		</div>
	{/if}
	<LoadMore hasMore={list.hasMore} busy={list.busy} onclick={() => list.more()} />
</div>

<p class="mt-6 text-center text-sm">
	<a class="inline-flex min-h-11 items-center text-ink-muted underline" href="/c/{data.community.slug}/about">About {data.community.name}</a>
</p>
