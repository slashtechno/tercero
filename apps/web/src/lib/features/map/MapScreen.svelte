<script lang="ts">
// The main screen: every place on one map, and a list of the ones the map shows. /map opens it where the person last
// looked; /c/:city opens it on that city. The URL holds the filters. The map's own position stays out of it, because
// each pan would otherwise load the page again.
import {
	boundingBox,
	boundsText,
	distanceKm,
	type LatLng,
	nearestCommunity,
} from '@tercero/shared';
import { untrack } from 'svelte';
import { navigating, page } from '$app/state';
import { home } from '$features/communities/home.ts';
import { placeHref } from '$features/places/href.ts';
import PlaceCard from '$features/places/PlaceCard.svelte';
import PlaceFilters from '$features/places/PlaceFilters.svelte';
import PlaceMap from '$features/places/PlaceMap.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { debounced } from '$lib/api/debounce.ts';
import { type Page, Paged } from '$lib/api/paged.svelte.ts';
import type { Community, FilterOptions, Pin, PlaceSummary } from '$lib/api/types.ts';
import { plural } from '$lib/format/text.ts';
import type { Bounds, Viewport } from '$lib/map';
import { urlState } from '$lib/url/params.svelte.ts';
import { Button, EmptyState, Icon, Input, List, Loading, LoadMore, TextLink } from '$ui';
import { type apiFilters, readFilters, writeFilters } from './filters.ts';
import { lastView } from './last-view.ts';

type Saved = { view: Viewport | null; selectedId: string | null };
let {
	communities,
	offer,
	pins,
	truncated,
	query,
	city = null,
	seed,
}: {
	communities: Community[];
	offer: FilterOptions;
	/** Every place that matches the filters, in every city. */
	pins: Pin[];
	truncated: boolean;
	/** The filters that `pins` were loaded with. */
	query: ReturnType<typeof apiFilters>;
	/** Open on this city. */
	city?: Pick<Community, 'id' | 'slug' | 'lat' | 'lng' | 'radiusKm'> | null;
	/** The first page of the city's list, so it is in the HTML that the server sends. */
	seed?: Page<PlaceSummary>;
} = $props();

const f = urlState((url) => readFilters(url, offer), writeFilters);
const refreshing = $derived(navigating.to?.url.pathname === page.url.pathname);

/** The part of a city that has places, or its middle when it has none. */
function areaOf(c: NonNullable<typeof city>): Bounds {
	const own = pins.filter((p) => p.community.slug === c.slug);
	if (!own.length) return boundingBox(c, Math.min(c.radiusKm, 5));
	const [lats, lngs] = [own.map((p) => p.lat), own.map((p) => p.lng)];
	return {
		south: Math.min(...lats),
		west: Math.min(...lngs),
		north: Math.max(...lats),
		east: Math.max(...lngs),
	};
}
function opening(): Viewport | Bounds {
	const last = city ? null : lastView.get();
	if (last) return last;
	const start = city ?? communities.find((c) => c.slug === home.get()) ?? communities[0];
	return start ? areaOf(start) : { lat: 0, lng: 0, zoom: 2 };
}

// `focus` is where we send the map. `view` and `bounds` are where it is.
let focus = $state.raw(opening());
let view = $state.raw<Viewport | null>(null);
let bounds = $state.raw<Bounds | null>(null);
let you = $state.raw<LatLng | null>(null);
let selectedId = $state<string | null>(null);

// Back from a place page, the map keeps its view and the open card. The page passes these to its `snapshot`.
export const capture = (): Saved => ({ view, selectedId });
export function restore(saved: Saved) {
	if (saved.view) focus = saved.view;
	selectedId = saved.selectedId;
}

function onview(now: Viewport, shown: Bounds | null) {
	view = now;
	lastView.set(now);
	// Hidden behind the list on a phone, the map shows nothing. The list keeps to what it showed last.
	if (shown) bounds = shown;
}

/** The city under the middle of the map. */
const here = $derived.by(() => {
	const nearest = view && nearestCommunity(communities, view);
	return nearest?.inside ? nearest.community : null;
});
$effect(() => {
	if (here) home.set(here.slug);
});

const inBounds = (p: LatLng, b: Bounds) =>
	p.lat >= b.south && p.lat <= b.north && p.lng >= b.west && p.lng <= b.east;
const inView = $derived(
	bounds
		? pins.filter((p) => inBounds(p, bounds as Bounds))
		: pins.filter((p) => p.community.slug === city?.slug),
);
/** Places match, but none where the map is. The list then offers the nearest ones. */
const elsewhere = $derived(!!bounds && inView.length === 0 && pins.length > 0);
const summary = $derived.by(() => {
	if (elsewhere || (!bounds && !city && pins.length)) return 'Nearest places';
	if (!inView.length) return '';
	return `${plural(inView.length, 'place')}${truncated ? ' or more' : ''}`;
});

const centre = $derived<LatLng>(
	view ?? ('zoom' in focus ? focus : { lat: focus.south, lng: focus.west }),
);
const near = (p: LatLng) => ({ near: `${p.lat.toFixed(5)},${p.lng.toFixed(5)}` });
const listQuery = $derived.by(() => {
	const sort = 'distance' as const;
	if (!bounds && city) return { ...query, communityId: city.id };
	if (!bounds || elsewhere) return { ...query, ...near(centre), sort };
	const within = boundsText(bounds);
	return you && !query.q ? { ...query, within, ...near(you), sort } : { ...query, within };
});
const list = new Paged<PlaceSummary>(
	(cursor) => unwrap(api.public.places.$get({ query: { ...listQuery, cursor } })),
	untrack(() => seed),
);
/** The query that the list on screen answers. */
let listed = untrack(() => (seed ? JSON.stringify(listQuery) : ''));
$effect(() =>
	debounced(
		() => JSON.stringify(listQuery),
		(key) => {
			if (key === listed) return;
			listed = key;
			list.reload();
		},
	),
);

/** The list row under the mouse, so the map can mark its pin. */
let hovered = $state<string | null>(null);
let controls = $state<HTMLElement>();
const mapView = $derived(f.view === 'map');
const filtered = $derived(!!(f.q || f.category || f.has.length || f.openNow));
const clear = () => Object.assign(f, { q: '', category: '', has: [], openNow: false });

/** Typing the name of a city offers to go there. */
const cities = $derived.by(() => {
	const typed = f.q.trim().toLowerCase();
	return typed.length < 2
		? []
		: communities.filter((c) => c.name.toLowerCase().includes(typed)).slice(0, 3);
});
function showNearest() {
	const [first] = pins.toSorted((a, b) => distanceKm(centre, a) - distanceKm(centre, b));
	if (first) focus = { lat: first.lat, lng: first.lng, zoom: 14 };
}
</script>

<!-- Phone: the map fills the screen under floating controls, or the list replaces it. From `lg` up both sit side by side. -->
<div class="lg:grid lg:h-[calc(100dvh-7rem)] lg:grid-cols-[26rem_1fr] lg:gap-5">
	<section class="flex min-h-0 flex-col">
		<div bind:this={controls} class="space-y-1.5 {mapView ? 'fixed inset-x-0 top-safe z-20 px-4 lg:static lg:z-auto lg:px-0' : ''}">
			<Input type="search" placeholder="Search places or cities" aria-label="Search places or cities" bind:value={f.q} class={mapView ? 'shadow-md lg:shadow-none' : ''} />
			{#if cities.length}
				<List>
					{#each cities as c (c.id)}
						<li><a href="/c/{c.slug}{mapView ? '' : '?view=list'}" class="flex min-h-11 items-center gap-2 px-3 text-sm hover:bg-surface-muted"><Icon name="map-pin" class="size-4 shrink-0 text-ink-muted" /><span class="min-w-0 flex-1 truncate font-medium">{c.name}</span><span class="text-ink-muted">{plural(c._count.places, 'place')}</span></a></li>
					{/each}
				</List>
			{/if}
			<PlaceFilters {offer} bind:category={f.category} bind:has={f.has} bind:openNow={f.openNow} matching={inView.length || pins.length} fade={mapView ? 'from-transparent lg:from-canvas' : 'from-canvas'} />
		</div>

		<div class="{mapView ? 'hidden lg:flex' : 'flex'} min-h-0 flex-1 flex-col">
			<div class="flex items-center justify-between gap-2 py-2">
				<p class="min-w-0 truncate text-sm text-ink-muted" aria-live="polite">
					{summary}{#if here}{summary && ' · '}<TextLink href="/c/{here.slug}/about">About {here.name}</TextLink>{/if}
				</p>
				<Button size="sm" variant="secondary" href="/add"><Icon name="plus" />Add a place</Button>
			</div>
			<div class="min-h-0 transition-opacity lg:overflow-y-auto {refreshing ? 'opacity-60' : ''}" aria-busy={refreshing}>
				{#if list.items.length}
					<List>{#each list.items as p (p.id)}<li><PlaceCard place={p} href={placeHref(p)} onhover={(on) => (hovered = on ? p.id : null)} /></li>{/each}</List>
				{:else if list.loading || !listed}
					<Loading shape="list" />
				{:else}
					<EmptyState title={filtered ? 'No places match' : 'No places yet'} body={filtered ? 'Try fewer filters, or add the place you have in mind.' : 'Know one? A moderator checks it before it appears.'}>
						<div class="flex justify-center gap-2">
							{#if filtered}<Button variant="secondary" onclick={clear}>Clear filters</Button>{/if}
							<Button href="/add">Add a place</Button>
						</div>
					</EmptyState>
				{/if}
				<LoadMore hasMore={list.hasMore} busy={list.busy} onclick={() => list.more()} />
			</div>
		</div>
	</section>

	<div class="{mapView ? 'fixed inset-x-0 top-bars bottom-nav z-0' : 'hidden'} lg:static lg:block lg:h-auto">
		<PlaceMap {pins} {truncated} {focus} {onview} onlocate={(at) => (you = at)} overlay={controls} highlightId={hovered} bind:selectedId>
			{#snippet bar()}
				{#if bounds && inView.length === 0}
					<div class="self-center lg:hidden">
						{#if pins.length}<Button size="sm" class="shadow-md" onclick={showNearest}>None here. Show the nearest</Button>
						{:else if filtered}<Button size="sm" class="shadow-md" onclick={clear}>No places match. Clear filters</Button>{/if}
					</div>
				{/if}
				<div class="flex justify-between gap-2 lg:hidden">
					<Button variant="secondary" class="shadow-md" href="/add"><Icon name="plus" />Add a place</Button>
					<Button variant="secondary" class="shadow-md" onclick={() => (f.view = 'list')}><Icon name="list" />List{#if inView.length}{' '}of {inView.length}{/if}</Button>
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
