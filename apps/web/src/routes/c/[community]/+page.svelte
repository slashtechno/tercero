<script lang="ts">
import { navigating, page } from '$app/state';
import PlaceCard from '$features/places/PlaceCard.svelte';
import PlaceFilters from '$features/places/PlaceFilters.svelte';
import PlaceMap from '$features/places/PlaceMap.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { PlaceSummary } from '$lib/api/types.ts';
import { currentPosition } from '$lib/platform';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { urlState } from '$lib/url/params.svelte.ts';
import { Button, EmptyState, Icon, List, LoadMore, PageHeader, Segmented, toasts } from '$ui';

const { data } = $props();

// Filter state mirrors the URL (see urlState). The load function refetches on every URL change.
const f = urlState(
	(s) => ({
		q: s.get('q') ?? '',
		category: s.get('category') ?? '',
		amenity: s.getAll('amenity'),
		openNow: s.get('openNow') === 'true',
		near: s.get('near') ?? '',
	}),
	(f) => {
		const params = new URLSearchParams();
		if (f.q) params.set('q', f.q);
		if (f.category) params.set('category', f.category);
		for (const a of f.amenity) params.append('amenity', a);
		if (f.openNow) params.set('openNow', 'true');
		if (f.near) params.set('near', f.near);
		return params;
	},
);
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
		toasts.fail(err, 'Location unavailable');
	} finally {
		locating = false;
	}
}

let view = $state<'list' | 'map'>('list');
const href = (p: { slug: string }) => `/c/${data.community.slug}/p/${p.slug}`;
</script>

<Seo title={pageTitle(data.community.name)} description={data.community.description || `Third spaces in ${data.community.name}, curated by the community.`} path="/c/{data.community.slug}" />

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
	<Segmented variant="pill" label="View" value={view} onchange={(v) => (view = v as 'list' | 'map')} options={[{ value: 'list', label: 'List', icon: 'list' }, { value: 'map', label: 'Map', icon: 'map' }]} />
</div>

<div class="mt-3 transition-opacity {refreshing ? 'opacity-60' : ''}" aria-busy={refreshing}>
	{#if list.items.length === 0}
		<EmptyState title="No places match" body="Remove a filter, or add the place you have in mind.">
			<Button href="/c/{data.community.slug}/suggest">Add a place</Button>
		</EmptyState>
	{:else if view === 'map'}
		<PlaceMap places={list.items} center={{ lat: data.community.lat, lng: data.community.lng }} hrefFor={href} />
	{:else}
		<List>{#each list.items as p (p.id)}<li><PlaceCard place={p} href={href(p)} /></li>{/each}</List>
	{/if}
	<LoadMore hasMore={list.hasMore} busy={list.busy} onclick={() => list.more()} />
</div>

<p class="mt-6 text-center text-sm">
	<a class="inline-flex min-h-11 items-center text-ink-muted underline" href="/c/{data.community.slug}/about">About {data.community.name}</a>
</p>
