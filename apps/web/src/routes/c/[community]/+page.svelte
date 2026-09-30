<script lang="ts">
import { goto } from '$app/navigation';
import { navigating, page } from '$app/state';
import FollowButton from '$features/communities/FollowButton.svelte';
import PlaceCard from '$features/places/PlaceCard.svelte';
import PlaceFilters from '$features/places/PlaceFilters.svelte';
import PlaceMap from '$features/places/PlaceMap.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { currentPosition } from '$lib/platform';
import { Button, Chip, EmptyState, Icon, PageHeader, toasts } from '$ui';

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

// Name-sorted lists page with a cursor; ranked ones (search, nearest) come in one page.
let places = $derived(data.places);
let cursor = $derived(data.nextCursor);
let loadingMore = $state(false);
async function loadMore() {
	if (!cursor || loadingMore) return;
	loadingMore = true;
	try {
		const next = await unwrap(
			api.public.communities[':communitySlug'].places.$get({
				param: { communitySlug: data.community.slug },
				query: { ...data.query, cursor },
			}),
		);
		places = [...places, ...next.items];
		cursor = next.nextCursor;
	} finally {
		loadingMore = false;
	}
}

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
	<title>{data.community.name} · Tercero</title>
	<meta name="description" content={data.community.description || `Third spaces in ${data.community.name}, curated by the community.`} />
</svelte:head>

<PageHeader title={data.community.name} subtitle={data.community.description} back="/">
	{#snippet actions()}
		<FollowButton communityId={data.community.id} />
		<Button size="sm" variant="secondary" href="/c/{data.community.slug}/about">About</Button>
	{/snippet}
</PageHeader>

<PlaceFilters categories={data.categories} bind:q={f.q} bind:category={f.category} bind:amenity={f.amenity} bind:openNow={f.openNow} />

<div class="mt-3 flex items-center justify-between gap-2">
	<Chip active={!!f.near} disabled={locating} onclick={toggleNearest}><Icon name="locate" class="mr-1 inline size-4" />Nearest first</Chip>
	<div class="flex gap-2">
		<Button variant="secondary" size="sm" onclick={() => (view = view === 'list' ? 'map' : 'list')}>
			<Icon name={view === 'list' ? 'map' : 'list'} />{view === 'list' ? 'Map' : 'List'}
		</Button>
		<Button size="sm" href="/c/{data.community.slug}/suggest"><Icon name="plus" />Add</Button>
	</div>
</div>

<div class="mt-4 transition-opacity {refreshing ? 'opacity-60' : ''}" aria-busy={refreshing}>
	{#if places.length === 0}
		<EmptyState title="No places match" body="Try fewer filters, or add the place you have in mind.">
			<Button href="/c/{data.community.slug}/suggest">Suggest a place</Button>
		</EmptyState>
	{:else if view === 'map'}
		<PlaceMap {places} center={{ lat: data.community.lat, lng: data.community.lng }} hrefFor={href} />
	{:else}
		<div class="grid gap-3">
			{#each places as p (p.id)}<PlaceCard place={p} href={href(p)} />{/each}
		</div>
	{/if}
	{#if cursor}
		<Button variant="secondary" class="mt-3 w-full" loading={loadingMore} onclick={loadMore}>Show more places</Button>
	{/if}
</div>
