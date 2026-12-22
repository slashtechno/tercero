<script lang="ts">
import { isFact } from '@tercero/shared';
import { navigating, page } from '$app/state';
import CitySwitcher from '$features/communities/CitySwitcher.svelte';
import PlaceCard from '$features/places/PlaceCard.svelte';
import PlaceFilters from '$features/places/PlaceFilters.svelte';
import PlaceMap from '$features/places/PlaceMap.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { PlaceSummary } from '$lib/api/types.ts';
import { plural } from '$lib/format/text.ts';
import type { Viewport } from '$lib/map';
import { currentPosition } from '$lib/platform';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { urlState } from '$lib/url/params.svelte.ts';
import { Button, EmptyState, Icon, Input, List, LoadMore, toasts } from '$ui';

const { data } = $props();

// Filter state mirrors the URL (see urlState). The load function refetches on every URL change.
const f = urlState(
	(s) => ({
		q: s.get('q') ?? '',
		category: data.categories.some((c) => c.slug === s.get('category'))
			? (s.get('category') ?? '')
			: '',
		has: s.getAll('has').filter(isFact),
		openNow: s.get('openNow') === 'true',
		near: s.get('near') ?? '',
		view: s.get('view') === 'list' ? 'list' : 'map',
	}),
	(f) => {
		const params = new URLSearchParams();
		if (f.q) params.set('q', f.q);
		if (f.category) params.set('category', f.category);
		for (const key of f.has) params.append('has', key);
		if (f.openNow) params.set('openNow', 'true');
		if (f.near) params.set('near', f.near);
		if (f.view === 'list') params.set('view', 'list');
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

// An old link can name a category with no places here. Its chip still shows, so it can be turned off.
const offer = $derived.by(() => {
	const chosen = data.categories.find((c) => c.slug === f.category);
	const listed = data.filters.categories.some((c) => c.slug === f.category);
	if (!chosen || listed) return data.filters;
	return { ...data.filters, categories: [...data.filters.categories, { ...chosen, count: 0 }] };
});
const matching = $derived(data.pins.length || list.items.length);
const counted = $derived(
	data.pinsTruncated ? `${data.pins.length}+ places` : plural(matching, 'place'),
);
/** The list row under the mouse, so the map can mark its pin. */
let hovered = $state<string | null>(null);
// Back from a place page, the map keeps its view and the open preview (SvelteKit stores this with the history entry).
let controls = $state<HTMLElement>();
let viewport = $state.raw<Viewport | null>(null);
let selectedId = $state<string | null>(null);
export const snapshot = {
	capture: () => ({ viewport, selectedId }),
	restore: (saved: { viewport: Viewport | null; selectedId: string | null }) => {
		viewport = saved.viewport;
		selectedId = saved.selectedId;
	},
};
const mapView = $derived(f.view === 'map');
const filtered = $derived(!!(f.q || f.category || f.has.length || f.openNow || f.near));
function clear() {
	Object.assign(f, { q: '', category: '', has: [], openNow: false, near: '' });
}
const addHref = $derived(`/c/${data.community.slug}/suggest`);
const href = (p: { slug: string }) => `/c/${data.community.slug}/p/${p.slug}`;
</script>

<Seo title={pageTitle(data.community.name)} description={data.community.description || `Cafés, libraries and parks in ${data.community.name}, with hours, Wi-Fi and outlets.`} path="/c/{data.community.slug}" />

<h1 class="sr-only">Places in {data.community.name}</h1>
<!-- Phone: the map fills the screen under floating controls, or the list replaces it. From `lg` up both sit side by side. -->
<div class="lg:grid lg:h-[calc(100dvh-7rem)] lg:grid-cols-[26rem_1fr] lg:gap-5">
	<section class="flex min-h-0 flex-col">
		<div bind:this={controls} class="space-y-1.5 {mapView ? 'fixed inset-x-0 top-safe z-20 px-4 lg:static lg:z-auto lg:px-0' : ''}">
			<div class="flex rounded-control border border-line bg-surface {mapView ? 'shadow-md lg:shadow-none' : ''}">
				<CitySwitcher community={data.community} communities={data.communities} class="max-w-[45%] shrink-0 border-r border-line px-3" />
				<Input type="search" placeholder="Search places" aria-label="Search places in {data.community.name}" bind:value={f.q} class="min-w-0 flex-1 border-0 bg-transparent focus:ring-inset" />
			</div>
			<PlaceFilters
				{offer}
				bind:category={f.category}
				bind:has={f.has}
				bind:openNow={f.openNow}
				nearest={!!f.near}
				{locating}
				onnearest={toggleNearest}
				{matching}
				fade={mapView ? 'from-transparent lg:from-canvas' : 'from-canvas'}
			/>
		</div>

		<div class="{mapView ? 'hidden lg:flex' : 'flex'} min-h-0 flex-1 flex-col">
			<div class="flex items-center justify-between gap-2 py-2">
				<p class="text-sm text-ink-muted" aria-live="polite">{matching ? counted : ''}</p>
				<Button size="sm" variant="secondary" href={addHref}><Icon name="plus" />Add a place</Button>
			</div>
			<div class="min-h-0 transition-opacity lg:overflow-y-auto {refreshing ? 'opacity-60' : ''}" aria-busy={refreshing}>
				{#if list.items.length === 0}
					<EmptyState title={filtered ? 'No places match' : 'No places yet'} body={filtered ? 'Try fewer filters, or add the place you have in mind.' : 'Know one? A moderator checks it before it appears.'}>
						<div class="flex justify-center gap-2">
							{#if filtered}<Button variant="secondary" onclick={clear}>Clear filters</Button>{/if}
							<Button href={addHref}>Add a place</Button>
						</div>
					</EmptyState>
				{:else}
					<List>{#each list.items as p (p.id)}<li><PlaceCard place={p} href={href(p)} onhover={(on) => (hovered = on ? p.id : null)} /></li>{/each}</List>
				{/if}
				<LoadMore hasMore={list.hasMore} busy={list.busy} onclick={() => list.more()} />
			</div>
		</div>
	</section>

	<div class="{mapView ? 'fixed inset-x-0 top-bars bottom-nav z-0' : 'hidden'} lg:static lg:block lg:h-auto">
		<PlaceMap pins={data.pins} truncated={data.pinsTruncated} communitySlug={data.community.slug} center={{ lat: data.community.lat, lng: data.community.lng }} hrefFor={href} overlay={controls} highlightId={hovered} bind:viewport bind:selectedId>
			{#snippet bar()}
				<div class="flex justify-between gap-2 lg:hidden">
					<Button variant="secondary" class="shadow-md" href={addHref}><Icon name="plus" />Add a place</Button>
					<Button variant="secondary" class="shadow-md" onclick={() => (f.view = 'list')}><Icon name="list" />List{#if matching}{' '}of {matching}{/if}</Button>
				</div>
			{/snippet}
		</PlaceMap>
	</div>
	{#if !mapView}
		<div class="pointer-events-none fixed inset-x-0 bottom-nav z-20 flex justify-center pb-2 lg:hidden">
			<Button class="pointer-events-auto shadow-lg" onclick={() => (f.view = 'map')}><Icon name="map" />Map</Button>
		</div>
	{/if}
</div>
