<script lang="ts">
// The main screen: every place in every city on one map, and a list of the ones the map shows. There is no current city:
// searching for one, or for yourself, only moves the map. The URL holds the filters. The map's position stays out of it,
// because each pan would otherwise load the page again.
import { boundsText, distanceKm, type LatLng, nearestCommunity } from '@tercero/shared';
import { navigating, page } from '$app/state';
import { home } from '$features/communities/home.ts';
import { placeHref } from '$features/places/href.ts';
import PlaceCard from '$features/places/PlaceCard.svelte';
import PlaceFilters from '$features/places/PlaceFilters.svelte';
import PlaceMap from '$features/places/PlaceMap.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { debounced } from '$lib/api/debounce.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { Community, FilterOptions, Pin, PlaceSummary } from '$lib/api/types.ts';
import { distanceText } from '$lib/format/distance.ts';
import { plural } from '$lib/format/text.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import type { Bounds, Viewport } from '$lib/map';
import { urlState } from '$lib/url/params.svelte.ts';
import { Button, EmptyState, Icon, Input, List, Loading, LoadMore, TextLink, toasts } from '$ui';
import { areaAround, areaOf, centreOf } from './area.ts';
import { type apiFilters, readFilters, writeFilters } from './filters.ts';
import { lastView } from './last-view.ts';
import { you } from './you.svelte.ts';

type Saved = { view: Viewport | null; selectedId: string | null };
let {
	communities,
	offer,
	pins,
	truncated,
	query,
}: {
	communities: Community[];
	offer: FilterOptions;
	/** Every place that matches the filters, in every city. */
	pins: Pin[];
	truncated: boolean;
	/** The filters that `pins` were loaded with. */
	query: ReturnType<typeof apiFilters>;
} = $props();

const f = urlState((url) => readFilters(url, offer), writeFilters);
const mapView = $derived(f.view === 'map');
const refreshing = $derived(navigating.to?.url.pathname === page.url.pathname);

function opening(): Viewport | Bounds {
	const last = lastView.get();
	if (last) return last;
	const start = communities.find((c) => c.slug === home.get()) ?? communities[0];
	if (!start) return { lat: 0, lng: 0, zoom: 2 };
	return areaOf(
		start,
		pins.filter((p) => p.community.slug === start.slug),
	);
}

// `focus` is where we send the map. `view` and `bounds` are where it is.
let focus = $state.raw(opening());
let view = $state.raw<Viewport | null>(null);
let bounds = $state.raw<Bounds | null>(null);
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

const filtered = $derived(!!(f.q || f.category || f.has.length || f.openNow));
const inBounds = (p: LatLng, b: Bounds) =>
	p.lat >= b.south && p.lat <= b.north && p.lng >= b.west && p.lng <= b.east;
const inView = $derived(bounds ? pins.filter((p) => inBounds(p, bounds as Bounds)) : []);
/** Places match, but none where the map is. */
const elsewhere = $derived(!!bounds && inView.length === 0 && pins.length > 0);
/** Then the list offers the nearest matches of a search or filter, or without one the nearest cities. */
const offerCities = $derived(elsewhere && !filtered);
const summary = $derived.by(() => {
	if (elsewhere || (!bounds && !mapView && pins.length))
		return filtered ? 'None here. The nearest:' : '';
	if (!inView.length) return '';
	return `${plural(inView.length, 'place')}${truncated ? ' or more' : ''}`;
});

const centre = $derived(centreOf(view ?? focus));
const near = (p: LatLng) => ({ near: `${p.lat.toFixed(5)},${p.lng.toFixed(5)}` });
const listQuery = $derived.by(() => {
	const sort = 'distance' as const;
	if (!bounds || elsewhere) return { ...query, ...near(centre), sort };
	const within = boundsText(bounds);
	return you.at && !query.q ? { ...query, within, ...near(you.at), sort } : { ...query, within };
});
const list = new Paged<PlaceSummary>((cursor) =>
	unwrap(api.public.places.$get({ query: { ...listQuery, cursor } })),
);
/** The query that the list on screen answers. */
let listed = $state('');
$effect(() => {
	if (offerCities) {
		// Empty it, so the next view does not start with rows from somewhere else.
		listed = '';
		list.set({ items: [], nextCursor: null });
		return;
	}
	return debounced(
		() => JSON.stringify(listQuery),
		(key) => {
			if (key === listed) return;
			listed = key;
			list.reload();
		},
	);
});

/** The list row under the mouse, so the map can mark its pin. */
let hovered = $state<string | null>(null);
let controls = $state<HTMLElement>();
const clear = () => Object.assign(f, { q: '', category: '', has: [], openNow: false });

/** Typing the name of a city offers to go there. */
const cities = $derived.by(() => {
	const typed = f.q.trim().toLowerCase();
	return typed.length < 2
		? []
		: communities.filter((c) => c.name.toLowerCase().includes(typed)).slice(0, 3);
});
async function goTo(c: Community) {
	f.q = '';
	const query = { communityId: c.id };
	const own = await unwrap(api.public.places.pins.$get({ query })).catch(() => ({ pins: [] }));
	focus = areaOf(c, own.pins);
}
/** The cities with places, closest to the middle of the map first. */
const nearestCities = $derived(
	communities
		.filter((c) => c._count.places)
		.map((c) => ({ ...c, km: distanceKm(centre, c) }))
		.sort((a, b) => a.km - b.km)
		.slice(0, 3),
);
const locating = new Busy();
const locate = () =>
	locating.run(async () => {
		try {
			focus = areaAround(await you.locate(), pins);
		} catch (err) {
			toasts.fail(err, 'Location unavailable');
		}
	});
function showNearest() {
	const [first] = pins.toSorted((a, b) => distanceKm(centre, a) - distanceKm(centre, b));
	if (first) focus = { lat: first.lat, lng: first.lng, zoom: 14 };
}
</script>

{#snippet cityRow(c: Community, distance?: string)}
	<button type="button" onclick={() => goTo(c)} class="flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm hover:bg-surface-muted">
		<Icon name="pin" class="size-4 shrink-0 text-ink-muted" /><span class="min-w-0 flex-1 truncate font-medium">{c.name}</span>
		<span class="text-ink-muted">{plural(c._count.places, 'place')}{#if distance}{' · '}{distance}{/if}</span>
	</button>
{/snippet}

<!-- Phone: the map fills the screen under floating controls, or the list replaces it. From `lg` up both sit side by side. -->
<div class="lg:grid lg:h-[calc(100dvh-7rem)] lg:grid-cols-[26rem_1fr] lg:gap-5">
	<section class="flex min-h-0 flex-col">
		<div bind:this={controls} class="space-y-1.5 {mapView ? 'fixed inset-x-0 top-safe z-20 px-4 lg:static lg:z-auto lg:px-0' : ''}">
			<Input type="search" placeholder="Search places or cities" aria-label="Search places or cities" bind:value={f.q} class={mapView ? 'shadow-md lg:shadow-none' : ''} />
			{#if cities.length}
				<List>{#each cities as c (c.id)}<li>{@render cityRow(c)}</li>{/each}</List>
			{/if}
			<PlaceFilters {offer} bind:category={f.category} bind:has={f.has} bind:openNow={f.openNow} matching={inView.length || pins.length} fade={mapView ? 'from-transparent lg:from-canvas' : 'from-canvas'} />
		</div>

		<div class="{mapView ? 'hidden lg:flex' : 'flex'} min-h-0 flex-1 flex-col">
			<div class="flex items-center justify-between gap-2 py-2">
				<p class="min-w-0 truncate text-sm text-ink-muted" aria-live="polite">
					{summary}{#if here}{summary && ' · '}<TextLink href="/c/{here.slug}">About {here.name}</TextLink>{/if}
				</p>
				<Button size="sm" variant="secondary" href="/add"><Icon name="plus" />Add a place</Button>
			</div>
			<div class="min-h-0 transition-opacity lg:overflow-y-auto {refreshing ? 'opacity-60' : ''}" aria-busy={refreshing}>
				{#if offerCities}
					<EmptyState title="No places here yet" body={nearestCities.length ? 'These cities have some:' : undefined}>
						<List class="text-left">{#each nearestCities as c (c.id)}<li>{@render cityRow(c, distanceText(c.km))}</li>{/each}</List>
					</EmptyState>
				{:else if list.items.length}
					<List>{#each list.items as p (p.id)}<li><PlaceCard place={p} href={placeHref(p)} showCommunity={!here} onhover={(on) => (hovered = on ? p.id : null)} /></li>{/each}</List>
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
		<PlaceMap {pins} {truncated} {focus} {onview} you={you.at} onlocate={locate} locating={locating.now} overlay={controls} highlightId={hovered} bind:selectedId>
			{#snippet bar()}
				{#if bounds && inView.length === 0}
					<div class="self-center lg:hidden">
						{#if offerCities && nearestCities[0]}{@const c = nearestCities[0]}<Button class="shadow-md" onclick={() => goTo(c)}>No places here. Go to {c.name}, {distanceText(c.km)}</Button>
						{:else if pins.length}<Button size="sm" class="shadow-md" onclick={showNearest}>None here. Show the nearest</Button>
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
