<script lang="ts">
// The main screen: one city. Its places in a list, beside a map that also shows the pins of other cities. The city and the
// filters are in the URL, and the page loads what matches. Moving the map never changes the list; over another city, the map
// offers to open that one.
import { distanceKm } from '@tercero/shared';
import { type ComponentProps, tick } from 'svelte';
import { navigating, page } from '$app/state';
import ActivityFeed from '$features/communities/ActivityFeed.svelte';
import CityLink from '$features/communities/CityLink.svelte';
import { placeHref } from '$features/places/href.ts';
import PlaceCard from '$features/places/PlaceCard.svelte';
import PlaceFilters from '$features/places/PlaceFilters.svelte';
import PlaceMap from '$features/places/PlaceMap.svelte';
import AppFooter from '$features/shell/AppFooter.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { Community, CommunityPage, FilterOptions, Pin, PlaceSummary } from '$lib/api/types.ts';
import { plural } from '$lib/format/text.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import type { Bounds, Viewport } from '$lib/map';
import { urlState } from '$lib/url/params.svelte.ts';
import { Button, EmptyState, Icon, Input, List, LoadMore } from '$ui';
import { areaOf } from './area.ts';
import { readCityState, writeCityState } from './filters.ts';
import { nearMe, you } from './near-me.svelte.ts';

type PlacesQuery = Parameters<typeof api.public.places.$get>[0]['query'];
type Page = { items: PlaceSummary[]; nextCursor: string | null };
type Saved = {
	view: Viewport | null;
	selectedId: string | null;
	/** What "Show more" added after the first page. */
	more: Page;
	scrollY: number;
};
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
	places: Page;
	/** Every place that matches the filters, in every city. */
	map: { pins: Pin[]; truncated: boolean };
} = $props();

const f = urlState((url) => readCityState(url, offer), writeCityState);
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

// Where we send the map. It starts on the whole city, and the person when they are in it.
// svelte-ignore state_referenced_locally
let focus = $state.raw<Viewport | Bounds>(areaOf(city, matches.get(city.slug) ?? [], you.at));
let view = $state.raw<Viewport | null>(null);
/** The other city the map was moved to: the one whose place is closest to the middle. */
const lookingAt = $derived.by(() => {
	if (!view) return null;
	const middle = view;
	let closest: { slug: string; km: number } | null = null;
	for (const pin of map.pins) {
		const km = distanceKm(middle, pin);
		if (!closest || km < closest.km) closest = { slug: pin.community.slug, km };
	}
	return communities.find((c) => c.slug === closest?.slug && c.id !== city.id) ?? null;
});
let selectedId = $state<string | null>(null);
export const capture = (): Saved => ({
	view,
	selectedId,
	more: {
		items: $state.snapshot(list.items).slice(places.items.length) as PlaceSummary[],
		nextCursor: list.nextCursor,
	},
	scrollY,
});
export async function restore(saved: Saved) {
	if (saved.view) focus = saved.view;
	selectedId = saved.selectedId;
	// The first page is freshly loaded. The rows after it come back too, so the page is long enough to scroll to where it was.
	const fresh = new Set(places.items.map((p) => p.id));
	const more = saved.more.items.filter((p) => !fresh.has(p.id));
	if (more.length)
		list.set({ items: [...places.items, ...more], nextCursor: saved.more.nextCursor });
	await tick();
	scrollTo(0, saved.scrollY);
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

<!-- Phone: the map fills the screen under floating controls, or the list replaces it. From `lg` up the page scrolls the list,
     and the search and the map stay in place. -->
<div class="lg:grid lg:grid-cols-[26rem_1fr] lg:items-start lg:gap-6">
	<section class="min-w-0">
		<div bind:this={controls} class="space-y-1.5 lg:sticky lg:top-bars lg:z-10 lg:-mt-4 lg:bg-canvas lg:pb-2 lg:pt-4 {mapView ? 'max-lg:fixed max-lg:inset-x-0 max-lg:top-safe max-lg:z-20 max-lg:px-4' : ''}">
			<Input type="search" placeholder="Search places or cities" aria-label="Search places or cities" bind:value={f.q} class={mapView ? 'max-lg:shadow-md' : ''} />
			{#if named.length}<List>{#each named as c (c.id)}<li><CityLink city={c} places={c._count.places} /></li>{/each}</List>{/if}
			<PlaceFilters {offer} bind:category={f.category} bind:has={f.has} bind:openNow={f.openNow} matching={count} fade={mapView ? 'from-transparent lg:from-canvas' : 'from-canvas'} />
		</div>

		<!-- On a phone with the map open the list is hidden, not left out: search engines read it. -->
		<div class="{mapView ? 'max-lg:hidden' : ''} space-y-8 pt-2">
			<div class="space-y-3">
				<div class="flex items-start justify-between gap-3">
					<div class="min-w-0">
						<h1 class="text-balance text-2xl font-semibold leading-tight tracking-tight">{city.name}</h1>
						<p class="text-sm text-ink-muted"><span aria-live="polite">{plural(count, 'place')}{map.truncated ? ' or more' : ''}</span>{#if city.description}{' · '}{city.description}{/if}</p>
					</div>
					<Button size="sm" variant="secondary" class="shrink-0" href="/add?city={city.slug}"><Icon name="plus" />Add a place</Button>
				</div>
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
					<List>{#each others as c (c.id)}<li><CityLink city={c} places={matches.get(c.slug)?.length ?? 0} search={page.url.search} /></li>{/each}</List>
				</section>
			{/if}
			<section>
				<h2 class="mb-2 font-semibold">Recent changes</h2>
				<ActivityFeed slug={city.slug} initial={activity} />
			</section>
			<AppFooter />
		</div>
	</section>

	<div class="{mapView ? 'fixed inset-x-0 top-bars bottom-nav z-0' : 'hidden'} lg:sticky lg:bottom-auto lg:top-[calc(var(--banner-h)+var(--topbar-h)+1rem)] lg:block lg:h-[calc(100dvh-var(--banner-h)-var(--topbar-h)-2rem)]">
		<PlaceMap pins={map.pins} truncated={map.truncated} {focus} onview={(now) => (view = now)} you={you.at} onlocate={locate} locating={locating.now} overlay={controls} highlightId={hovered} bind:selectedId>
			{#snippet bar()}
				{#if lookingAt}<Button class="max-w-full self-center shadow-md" href="/c/{lookingAt.slug}{page.url.search}"><span class="truncate">See {plural(matches.get(lookingAt.slug)?.length ?? 0, 'place')} in {lookingAt.name}</span></Button>{/if}
				<!-- A phone hides the list, so the map says it when there is nothing in this city. -->
				{#if count === 0}
					<div class="flex flex-wrap items-center justify-center gap-2 rounded-lg bg-surface p-3 text-sm shadow-md lg:hidden">
						<p class="font-medium">{filtered ? `No places match in ${city.name}` : `No places in ${city.name} yet`}</p>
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
