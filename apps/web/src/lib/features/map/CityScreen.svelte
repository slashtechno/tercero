<script lang="ts">
// The main screen: one city. Its places in a list, beside a map that also shows the pins of other cities. The city and the
// filters are in the URL, and the page loads what matches. Moving the map changes nothing else.
import { hasRole } from '@tercero/authz';
import { distanceKm } from '@tercero/shared';
import type { ComponentProps } from 'svelte';
import { navigating, page } from '$app/state';
import ActivityFeed from '$features/communities/ActivityFeed.svelte';
import FollowButton from '$features/communities/FollowButton.svelte';
import { placeHref } from '$features/places/href.ts';
import PlaceCard from '$features/places/PlaceCard.svelte';
import PlaceFilters from '$features/places/PlaceFilters.svelte';
import PlaceMap from '$features/places/PlaceMap.svelte';
import AppFooter from '$features/shell/AppFooter.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { Community, CommunityPage, FilterOptions, Pin, PlaceSummary } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { plural } from '$lib/format/text.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import type { Bounds, Viewport } from '$lib/map';
import { urlState } from '$lib/url/params.svelte.ts';
import { Button, EmptyState, Icon, Input, List, LoadMore } from '$ui';
import { areaOf } from './area.ts';
import { readFilters, writeFilters } from './filters.ts';
import { nearMe, you } from './near-me.svelte.ts';

type PlacesQuery = Parameters<typeof api.public.places.$get>[0]['query'];
type Saved = { view: Viewport | null; selectedId: string | null };
let {
	community: city,
	communities,
	offer,
	activity,
	query,
	places,
	map,
}: {
	community: CommunityPage;
	communities: Community[];
	offer: FilterOptions;
	activity: ComponentProps<typeof ActivityFeed>['initial'];
	/** What `places` was loaded with, to load more of the same. */
	query: PlacesQuery;
	/** The first page of this city's places that match the filters. */
	places: { items: PlaceSummary[]; nextCursor: string | null };
	/** Every place that matches the filters, in every city. */
	map: { pins: Pin[]; truncated: boolean };
} = $props();

const f = urlState((url) => readFilters(url, offer), writeFilters);
const mapView = $derived(f.view === 'map');
const refreshing = $derived(navigating.to?.url.pathname === page.url.pathname);
const filtered = $derived(!!(f.q || f.category || f.has.length || f.openNow));
const clear = () => Object.assign(f, { q: '', category: '', has: [], openNow: false });

const list = new Paged<PlaceSummary>((cursor) =>
	unwrap(api.public.places.$get({ query: { ...query, cursor } })),
);
// Once now, so the rows are in the HTML that the server sends, and again after each load.
// svelte-ignore state_referenced_locally
list.set(places);
$effect(() => list.set(places));

/** How many places match in each city. */
const matches = $derived(Map.groupBy(map.pins, (p) => p.community.slug));
const count = $derived(matches.get(city.slug)?.length ?? places.items.length);
/** Other cities with a match, closest first: a neighbour, or where the thing searched for is. */
const others = $derived(
	communities
		.filter((c) => c.id !== city.id && matches.has(c.slug))
		.sort((a, b) => distanceKm(city, a) - distanceKm(city, b))
		.slice(0, 5),
);
/** Typing the name of a city offers to go there. */
const named = $derived.by(() => {
	const typed = f.q.trim().toLowerCase();
	return typed.length < 2
		? []
		: communities.filter((c) => c.name.toLowerCase().includes(typed)).slice(0, 3);
});

// Where we send the map. It starts on the whole city.
// svelte-ignore state_referenced_locally
let focus = $state.raw<Viewport | Bounds>(areaOf(city, matches.get(city.slug) ?? []));
let view: Viewport | null = null;
let selectedId = $state<string | null>(null);
export const capture = (): Saved => ({ view, selectedId });
export function restore(saved: Saved) {
	if (saved.view) focus = saved.view;
	selectedId = saved.selectedId;
}
const locating = new Busy();
const locate = () =>
	locating.run(async () => {
		if ((await nearMe(communities)) && you.at) focus = { ...you.at, zoom: 15 };
	});

/** The list row under the mouse, so the map can mark its pin. */
let hovered = $state<string | null>(null);
let controls = $state<HTMLElement>();
</script>

{#snippet cityLink(c: Community, places: number, search = '')}
	<li>
		<a href="/c/{c.slug}{search}" class="flex min-h-11 items-center gap-2 px-3 text-sm hover:bg-surface-muted">
			<Icon name="pin" class="size-4 shrink-0 text-ink-muted" /><span class="min-w-0 flex-1 truncate font-medium">{c.name}</span>
			<span class="text-ink-muted">{plural(places, 'place')}</span>
		</a>
	</li>
{/snippet}

<!-- Phone: the map fills the screen under floating controls, or the list replaces it. From `lg` up both sit side by side. -->
<div class="lg:grid lg:h-[calc(100dvh-7rem)] lg:grid-cols-[26rem_1fr] lg:gap-5">
	<section class="flex min-h-0 flex-col">
		<div bind:this={controls} class="space-y-1.5 {mapView ? 'fixed inset-x-0 top-safe z-20 px-4 lg:static lg:z-auto lg:px-0' : ''}">
			<Input type="search" placeholder="Search {city.name} or go to a city" aria-label="Search {city.name} or go to a city" bind:value={f.q} class={mapView ? 'shadow-md lg:shadow-none' : ''} />
			{#if named.length}<List>{#each named as c (c.id)}{@render cityLink(c, c._count.places)}{/each}</List>{/if}
			<PlaceFilters {offer} bind:category={f.category} bind:has={f.has} bind:openNow={f.openNow} matching={count} fade={mapView ? 'from-transparent lg:from-canvas' : 'from-canvas'} />
		</div>

		<!-- On a phone with the map open the list is hidden, not left out: search engines read it. -->
		<div class="{mapView ? 'hidden lg:block' : ''} min-h-0 flex-1 space-y-6 pt-3 lg:overflow-y-auto">
			<div class="space-y-3">
				<div class="flex items-start justify-between gap-2">
					<div class="min-w-0">
						<h1 class="text-balance text-2xl font-semibold leading-tight tracking-tight">{city.name}</h1>
						<p class="text-sm text-ink-muted" aria-live="polite">{plural(count, 'place')}{map.truncated ? ' or more' : ''}</p>
					</div>
					<div class="flex shrink-0 gap-2">
						<FollowButton communityId={city.id} />
						<Button size="sm" variant="secondary" href="/add?city={city.slug}"><Icon name="plus" />Add a place</Button>
					</div>
				</div>
				{#if city.description}<p class="text-sm leading-relaxed">{city.description}</p>{/if}
				{#if hasRole(me.principal, 'MODERATOR')}<Button size="sm" variant="secondary" href="/staff?communityId={city.id}">Review queue</Button>{/if}
				<div class="transition-opacity {refreshing ? 'opacity-60' : ''}" aria-busy={refreshing}>
					{#if list.items.length}
						<List>{#each list.items as p (p.id)}<li><PlaceCard place={p} href={placeHref(p)} onhover={(on) => (hovered = on ? p.id : null)} /></li>{/each}</List>
					{:else}
						<EmptyState title={filtered ? 'No places match' : 'No places yet'} body={filtered ? 'Try fewer filters, or add the place you have in mind.' : 'Know one? A moderator checks it before it appears.'}>
							{#if filtered}<Button variant="secondary" onclick={clear}>Clear filters</Button>{/if}
						</EmptyState>
					{/if}
					<LoadMore hasMore={list.hasMore} busy={list.busy} onclick={() => list.more()} />
				</div>
			</div>

			{#if others.length}
				<section>
					<h2 class="mb-2 font-semibold">In other cities</h2>
					<List>{#each others as c (c.id)}{@render cityLink(c, matches.get(c.slug)?.length ?? 0, page.url.search)}{/each}</List>
				</section>
			{/if}
			<section>
				<h2 class="mb-2 font-semibold">Recent changes</h2>
				<ActivityFeed slug={city.slug} initial={activity} />
			</section>
			<AppFooter />
		</div>
	</section>

	<div class="{mapView ? 'fixed inset-x-0 top-bars bottom-nav z-0' : 'hidden'} lg:static lg:block lg:h-auto">
		<PlaceMap pins={map.pins} truncated={map.truncated} {focus} onview={(now) => (view = now)} you={you.at} onlocate={locate} locating={locating.now} overlay={controls} highlightId={hovered} bind:selectedId>
			{#snippet bar()}
				<!-- A phone hides the list, so the map says it when there is nothing in this city. -->
				{#if count === 0}
					<div class="flex flex-wrap items-center justify-center gap-2 rounded-lg bg-surface p-3 text-sm shadow-md lg:hidden">
						<p class="font-medium">{filtered ? `No places match in ${city.name}` : `No places in ${city.name} yet`}</p>
						{#if others[0]}{@const c = others[0]}<Button size="sm" href="/c/{c.slug}{page.url.search}">{plural(matches.get(c.slug)?.length ?? 0, 'place')} in {c.name}</Button>{/if}
						{#if filtered}<Button size="sm" variant="secondary" onclick={clear}>Clear filters</Button>{/if}
					</div>
				{/if}
				<div class="flex justify-between gap-2 lg:hidden">
					<Button variant="secondary" class="shadow-md" href="/add?city={city.slug}"><Icon name="plus" />Add a place</Button>
					<Button variant="secondary" class="shadow-md" onclick={() => (f.view = 'list')}><Icon name="list" />List of {count}</Button>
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
