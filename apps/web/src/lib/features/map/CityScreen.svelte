<script lang="ts">
// The main screen: one city. Its places in a list, beside a map that also shows the pins of other cities. The city and the
// filters are in the URL, and the page loads what matches. Moving the map to another city, or tapping a pin there, opens it in place.
import { distanceKm } from '@tercero/shared';
import { tick } from 'svelte';
import { goto, preloadData } from '$app/navigation';
import { navigating, page } from '$app/state';
import AskForCity from '$features/communities/AskForCity.svelte';
import CityChooser from '$features/communities/CityChooser.svelte';
import CityLink from '$features/communities/CityLink.svelte';
import { citiesNamed } from '$features/communities/named.ts';
import { REQUEST_PARAM } from '$features/communities/request-link.ts';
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
import type { Bounds, MapSight, Viewport } from '$lib/map';
import { urlState } from '$lib/url/params.svelte.ts';
import { Button, EmptyState, Icon, Input, List, LoadMore, Sheet, TextLink } from '$ui';
import { areaOf, cityInSight } from './area.ts';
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
	query,
	places,
	map,
}: {
	community: CommunityPage;
	communities: Community[];
	offer: FilterOptions;
	/** What `places` was loaded with, to load more of the same. */
	query: PlacesQuery;
	/** The first page of this city's places that match the filters. */
	places: Page;
	/** Every place that matches the filters, in every city. */
	map: { pins: Pin[]; truncated: boolean };
} = $props();

const f = urlState((url) => readCityState(url, offer), writeCityState);
const mapView = $derived(f.view === 'map');
const refreshing = $derived(navigating.to?.route.id === page.route.id);
const filtered = $derived(!!(f.q || f.category || f.has.length || f.openNow));
const addHref = $derived(`/add?city=${city.slug}`);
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
const named = $derived(f.q.trim().length < 2 ? [] : citiesNamed(communities, f.q).slice(0, 3));

/** The search found no place and no city anywhere, so it may be the name of a city that is not here. */
const foundNothing = $derived(!!f.q.trim() && !map.pins.length && !named.length);

// Where we send the map. It starts on the whole city, and the person when they are in it.
// svelte-ignore state_referenced_locally
let focus = $state.raw<Viewport | Bounds>(areaOf(city, matches.get(city.slug) ?? [], you.at));
let view: MapSight | null = null;
let selectedId = $state<string | null>(null);
let choosing = $state(false);
// One panel at a time: asking for a city takes the place of the list it was opened from.
$effect(() => {
	if (page.url.searchParams.has(REQUEST_PARAM)) choosing = false;
});

/** The city that the map led to. The map is there already, so opening it must not move the map again. */
let ledTo: string | null = null;
/** Opens a city and leaves the map alone. `wanted`: whether the person still looks at it once it has loaded. */
async function openInPlace(slug: string, wanted: () => boolean) {
	if (slug === city.slug) return;
	const from = page.url.href;
	const href = `/c/${slug}${page.url.search}`;
	// Load it first: when that fails, or they have moved on by then, this city stays.
	// A failed load answers with the data of the page that is open, so look at whose data came back.
	const loaded = await preloadData(href).catch(() => null);
	if (loaded?.type !== 'loaded' || loaded.data.community?.slug !== slug) return;
	if (navigating.to || page.url.href !== from || !wanted()) return;
	ledTo = slug;
	// Using the map is not a step to go Back from.
	goto(href, { replaceState: true, keepFocus: true });
}
function onview(now: MapSight, byPerson: boolean) {
	view = now;
	if (!byPerson) return;
	const next = cityInSight(communities, city, now);
	openInPlace(next.slug, () => cityInSight(communities, city, view ?? now) === next);
}
// The same screen shows the next city: by a link, the city's name, or the map.
// svelte-ignore state_referenced_locally
let shown = city.id;
$effect(() => {
	if (city.id === shown) return;
	shown = city.id;
	choosing = false;
	if (city.slug !== ledTo) {
		selectedId = null;
		focus = areaOf(city, matches.get(city.slug) ?? [], you.at);
	}
	ledTo = null;
});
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
			<div class="flex gap-2">
				<Input type="search" placeholder="Search places or cities" aria-label="Search places or cities" bind:value={f.q} class="min-w-0 flex-1 {mapView ? 'max-lg:shadow-md' : ''}" />
				<PlaceFilters {offer} bind:category={f.category} bind:has={f.has} bind:openNow={f.openNow} matching={count} class={mapView ? 'max-lg:shadow-md' : ''} />
			</div>
			{#if named.length}<List>{#each named as c (c.id)}<li><CityLink city={c} places={c._count.places} /></li>{/each}</List>{/if}
		</div>

		<!-- On a phone with the map open the list is hidden, not left out: search engines read it. -->
		<div class="{mapView ? 'max-lg:hidden' : ''} space-y-8 pt-2">
			<div class="space-y-3">
				<div>
						<h1 class="text-2xl font-semibold leading-tight tracking-tight">
							{#if communities.length > 1}
								<button type="button" title="Choose another city" onclick={() => (choosing = true)} class="group flex items-center gap-1.5 text-left hover:text-brand-ink"><span class="text-balance">{city.name}</span><Icon name="chevron-down" class="size-5 shrink-0 text-ink-muted group-hover:text-brand-ink" /></button>
							{:else}{city.name}{/if}
						</h1>
						<p class="text-sm text-ink-muted"><span aria-live="polite">{plural(count, 'place')}{map.truncated ? ' or more' : ''}</span></p>
				</div>
				<div class="transition-opacity {refreshing ? 'opacity-60' : ''}" aria-busy={refreshing}>
					{#if list.items.length}
						<List>{#each list.items as p (p.id)}<li><PlaceCard place={p} href={placeHref(p)} onhover={(on) => (hovered = on ? p.id : null)} /></li>{/each}</List>
					{:else}
						<EmptyState title={filtered ? 'No places match' : 'No places yet'} body={filtered ? 'Try fewer filters, or add the place you have in mind.' : 'Know one? A moderator checks it before it appears.'}>
							<div class="flex flex-wrap justify-center gap-2">
								{#if filtered}<Button variant="secondary" onclick={clear}>Clear filters</Button>{/if}
								<Button variant="secondary" href={addHref}><Icon name="plus" />Add a place</Button>
							</div>
							{#if foundNothing}<div class="mt-3"><AskForCity question="Looking for a city?" /></div>{/if}
						</EmptyState>
					{/if}
					<LoadMore hasMore={list.hasMore} busy={list.busy} onclick={() => list.more()} />
				</div>
				{#if list.items.length}<p class="text-sm text-ink-muted">Know one that's missing? <TextLink href={addHref}>Add a place</TextLink></p>{/if}
			</div>

			{#if count === 0 && others.length}
				<section>
					<h2 class="mb-2 font-semibold">In other cities</h2>
					<List>{#each others as c (c.id)}<li><CityLink city={c} places={matches.get(c.slug)?.length ?? 0} search={page.url.search} /></li>{/each}</List>
				</section>
			{/if}
			<AppFooter />
		</div>
	</section>

	<div class="{mapView ? 'fixed inset-x-0 top-bars bottom-nav z-0' : 'hidden'} lg:sticky lg:bottom-auto lg:top-[calc(var(--banner-h)+var(--topbar-h)+1rem)] lg:block lg:h-[calc(100dvh-var(--banner-h)-var(--topbar-h)-2rem)]">
		<PlaceMap pins={map.pins} truncated={map.truncated} {focus} {onview} onselect={(pin) => openInPlace(pin.community.slug, () => selectedId === pin.id)} you={you.at} onlocate={locate} locating={locating.now} overlay={controls} highlightId={hovered} bind:selectedId>
			{#snippet bar()}
				<!-- A phone hides the list: a button opens it, or the map says that there is nothing in this city. -->
				{#if count === 0}
					<div class="flex flex-wrap items-center justify-center gap-2 rounded-lg bg-surface p-3 text-sm shadow-md lg:hidden">
						<p class="w-full text-center font-medium">{filtered ? `No places match in ${city.name}` : `No places in ${city.name} yet`}</p>
						{#if others[0]}{@const c = others[0]}<Button size="sm" href="/c/{c.slug}{page.url.search}">{plural(matches.get(c.slug)?.length ?? 0, 'place')} in {c.name}</Button>{/if}
						{#if filtered}<Button size="sm" variant="secondary" onclick={clear}>Clear filters</Button>{/if}
						<Button size="sm" variant="secondary" href={addHref}><Icon name="plus" />Add a place</Button>
						{#if foundNothing}<AskForCity question="Looking for a city?" />{/if}
					</div>
				{:else}
					<div class="flex justify-center lg:hidden">
						<Button variant="secondary" class="min-w-0 shadow-md" onclick={() => (f.view = 'list')}><Icon name="list" class="size-4 shrink-0" /><span class="truncate"><span class="sr-only">List: </span>{count} in {city.name}</span></Button>
					</div>
				{/if}
			{/snippet}
		</PlaceMap>
	</div>
	{#if !mapView}
		<div class="pointer-events-none fixed inset-x-0 bottom-nav z-20 flex justify-center pb-2 lg:hidden">
			<Button class="pointer-events-auto shadow-lg" onclick={() => (f.view = 'map')}><Icon name="map" />Map</Button>
		</div>
	{/if}
</div>

<Sheet bind:open={choosing} title="Choose a city">
	<CityChooser cities={communities.filter((c) => c.id !== city.id)} places={(c) => matches.get(c.slug)?.length ?? 0} search={page.url.search} />
</Sheet>
