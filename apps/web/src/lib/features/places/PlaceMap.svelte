<script lang="ts">
// The community map. Each place is a pin in its category colour; close pins merge into numbered clusters. Tapping a pin
// opens a preview card at the bottom (as in Google Maps); tapping empty map, or pressing Escape, closes it. The card
// links to the place page. The parent can keep `viewport` and `selectedId` across navigation (see the page's snapshot).
import { type ComponentProps, mount, onMount, unmount, untrack } from 'svelte';
import { api, unwrap } from '$lib/api/client.ts';
import type { Pin } from '$lib/api/types.ts';
import { createMap, type MapView, type Viewport } from '$lib/map';
import { currentPosition } from '$lib/platform';
import { IconButton, PlaceTile, toasts } from '$ui';
import MapPin from './MapPin.svelte';
import PlaceCard from './PlaceCard.svelte';

let {
	pins,
	truncated = false,
	communitySlug,
	center,
	hrefFor,
	addHref,
	overlay,
	viewport = $bindable(null),
	selectedId = $bindable(null),
}: {
	pins: Pin[];
	/** The API had more matches than it returns. The map says so. */
	truncated?: boolean;
	communitySlug: string;
	center: { lat: number; lng: number };
	hrefFor: (p: { slug: string }) => string;
	/** Where the "add a place" button leads. */
	addHref: string;
	/** Controls floating over the map (the page's search box). Fitted pins stay clear of them. */
	overlay?: HTMLElement;
	/** Where the map is looking. Set it from outside to move the map; it is not an echo of the map's own moves. */
	viewport?: Viewport | null;
	selectedId?: string | null;
} = $props();
let el: HTMLDivElement;
let view = $state<MapView | null>(null);
let failed = $state(false);
let locating = $state(false);
const selectedPin = $derived(pins.find((p) => p.id === selectedId));

/** Marks where the person is and centres the map there. */
async function showMe() {
	locating = true;
	try {
		const here = await currentPosition();
		view?.setYou(here);
		view?.setCenter(here, 15);
	} catch (err) {
		toasts.fail(err, 'Location unavailable');
	} finally {
		locating = false;
	}
}

// The last view the map reported. A different `viewport` value came from outside (history restore), so the map follows it.
let reported: Viewport | null = null;
onMount(() => {
	let gone = false;
	createMap(el, { center, zoom: 13 })
		.then((v) => {
			if (gone) return v.destroy();
			v.onTap(() => (selectedId = null));
			v.onMove((now) => {
				reported = now;
				viewport = now;
			});
			view = v;
		})
		.catch(() => (failed = true));
	return () => {
		gone = true;
		view?.destroy();
	};
});
$effect(() => {
	if (view && viewport && viewport !== reported) view.setCenter(viewport, viewport.zoom, false);
});

/** How many pixels of the map's top edge the overlay covers (none when it sits beside the map, as on a wide screen). */
function coveredTop() {
	if (!overlay) return 0;
	const o = overlay.getBoundingClientRect();
	const m = el.getBoundingClientRect();
	const sideBySide = o.right <= m.left || o.left >= m.right;
	return sideBySide ? 0 : Math.max(0, Math.min(o.bottom, m.bottom) - Math.max(o.top, m.top));
}

// One pin component per place. `states` lets the selection change restyle them without rebuilding the markers (which would re-fit the map).
const states = new Map<string, { selected: boolean }>();
let firstDraw = true;

// Redraw whenever the pins change (a filter or search changed).
$effect(() => {
	if (!view) return;
	const open = untrack(() => selectedId);
	// The very first draw keeps a restored view. Later draws fit the new results.
	const keepView = firstDraw && untrack(() => viewport);
	firstDraw = false;
	const mounted: Record<string, unknown>[] = [];
	states.clear();
	view.setMarkers(
		pins.map((p) => {
			const props = $state({ category: p.category, selected: p.id === open });
			const element = document.createElement('div');
			mounted.push(mount(MapPin, { target: element, props }));
			states.set(p.id, props);
			return {
				at: { lat: p.lat, lng: p.lng },
				title: p.name,
				element,
				size: 40,
				onSelect: () => {
					selectedId = p.id;
					view?.setCenter({ lat: p.lat, lng: p.lng });
				},
			};
		}),
		keepView ? false : { top: coveredTop },
	);
	return () => {
		for (const m of mounted) unmount(m);
	};
});

$effect(() => {
	for (const [id, props] of states) props.selected = id === selectedId;
});

// The preview card shows the pin's name at once, then the full row once it arrives.
let preview = $state<ComponentProps<typeof PlaceCard>['place'] | null>(null);
$effect(() => {
	const slug = selectedPin?.slug;
	preview = null;
	if (!slug) return;
	let stale = false;
	unwrap(
		api.public.communities[':communitySlug'].places[':placeSlug'].$get({
			param: { communitySlug, placeSlug: slug },
		}),
	)
		.then((p) => {
			if (!stale) preview = p;
		})
		.catch(() => {});
	return () => {
		stale = true;
	};
});
</script>

<!-- Fills its parent. The tinted box stays until the map library has loaded, so nothing jumps. If it never loads, the list still works. -->
<div
	role="presentation"
	onkeydown={(e) => e.key === 'Escape' && (selectedId = null)}
	class="relative h-full min-h-72 overflow-hidden bg-surface-muted lg:rounded-card lg:border lg:border-line {view || failed ? '' : 'animate-pulse'}"
>
	<!-- Below `lg` the map is full screen and the search controls float over the zoom buttons, so they hide. -->
	<div bind:this={el} class="absolute inset-0 max-lg:[&_.leaflet-control-zoom]:hidden"></div>
	{#if view}
		<div class="absolute right-3 z-[500] flex flex-col gap-3 transition-[bottom] {selectedPin ? 'bottom-32' : 'bottom-6'}">
			<IconButton class="lg:hidden" icon="plus" label="Add a place" href={addHref} />
			<IconButton icon="locate" label="Show my location" onclick={showMe} busy={locating} />
		</div>
		{#if truncated}<p class="absolute bottom-8 left-3 z-[500] max-w-[60%] rounded-full bg-surface px-3 py-1 text-xs text-ink-muted shadow-md">Too many places to show them all. Search or filter to narrow it down.</p>{/if}
	{/if}
	{#if selectedPin}
		<div class="absolute inset-x-3 bottom-3 z-[500] overflow-hidden rounded-card border border-line bg-surface shadow-lg">
			{#if preview}
				<PlaceCard place={preview} href={hrefFor(preview)} />
			{:else}
				<a href={hrefFor(selectedPin)} class="flex min-h-16 items-center gap-3 px-4 py-3">
					<PlaceTile category={selectedPin.category} />
					<span class="truncate font-semibold">{selectedPin.name}</span>
				</a>
			{/if}
		</div>
	{/if}
	{#if failed}<p class="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-ink-muted">The map could not load. Use the list instead.</p>{/if}
</div>
