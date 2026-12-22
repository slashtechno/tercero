<script lang="ts">
// The map of places. Each place is a pin; pins that would overlap merge into a numbered one. Tapping a pin
// opens a preview card at the bottom (as in Google Maps); tapping empty map, or pressing Escape, closes it. The card
// links to the place page.
import { middleOf } from '@tercero/shared';
import { type ComponentProps, mount, onMount, type Snippet, tick, unmount, untrack } from 'svelte';
import { api, unwrap } from '$lib/api/client.ts';
import type { Pin } from '$lib/api/types.ts';
import { type Bounds, createMap, type LatLng, type MapView, type Viewport } from '$lib/map';
import { currentPosition } from '$lib/platform';
import { Icon, IconButton, PlaceTile, toasts } from '$ui';
import { placeHref } from './href.ts';
import MapPin from './MapPin.svelte';
import PlaceCard from './PlaceCard.svelte';

let {
	pins,
	truncated = false,
	focus,
	overlay,
	highlightId = null,
	bar,
	onview,
	onlocate,
	selectedId = $bindable(null),
}: {
	pins: Pin[];
	/** The API had more matches than it returns. The map says so. */
	truncated?: boolean;
	/** Where to look: a view, or an area to fit. A new object moves the map there. */
	focus: Viewport | Bounds;
	/** Controls floating over the map (the page's search box). Fitted pins stay clear of them. */
	overlay?: HTMLElement;
	/** A pin to mark without opening its card: the list row under the mouse. */
	highlightId?: string | null;
	/** Buttons along the bottom edge. They move up when a card opens. */
	bar?: Snippet;
	/** Where the map looks now, at once and after each move. `bounds` is null while the map is hidden. */
	onview: (view: Viewport, bounds: Bounds | null) => void;
	/** The person asked where they are. */
	onlocate: (at: LatLng) => void;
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
		onlocate(here);
	} catch (err) {
		toasts.fail(err, 'Location unavailable');
	} finally {
		locating = false;
	}
}

/** The last `focus` the map went to. */
let shown: Viewport | Bounds | null = null;
function look(map: MapView, animate: boolean) {
	shown = focus;
	if ('zoom' in focus) map.setCenter(focus, focus.zoom, animate);
	else map.show(focus, coveredTop, animate);
}
onMount(() => {
	let gone = false;
	const start = 'zoom' in focus ? focus : { ...middleOf(focus), zoom: 13 };
	createMap(el, { center: start, zoom: start.zoom })
		.then((v) => {
			if (gone) return v.destroy();
			v.onTap(() => (selectedId = null));
			// Look first, so the first view reported is the right one.
			look(v, false);
			v.onMove(onview);
			view = v;
		})
		.catch(() => (failed = true));
	return () => {
		gone = true;
		view?.destroy();
	};
});
$effect(() => {
	if (view && focus !== shown) look(view, true);
});

/** How many pixels of the map's top edge the overlay covers (none when it sits beside the map, as on a wide screen). */
function coveredTop() {
	if (!overlay) return 0;
	const o = overlay.getBoundingClientRect();
	const m = el.getBoundingClientRect();
	const sideBySide = o.right <= m.left || o.left >= m.right;
	return sideBySide ? 0 : Math.max(0, Math.min(o.bottom, m.bottom) - Math.max(o.top, m.top));
}

// One pin component per place. `states` lets the selection change restyle them without rebuilding the markers.
const states = new Map<string, { selected: boolean }>();

// Redraw whenever the pins change (a filter or search changed).
$effect(() => {
	if (!view) return;
	const open = untrack(() => selectedId);
	const mounted: Record<string, unknown>[] = [];
	states.clear();
	view.setMarkers(
		pins.map((p) => {
			const props = $state({ icon: p.category.icon, selected: p.id === open });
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
				},
			};
		}),
	);
	return () => {
		for (const m of mounted) unmount(m);
	};
});

$effect(() => {
	// Read here, not in the loop: before the first draw `states` is empty, and the effect would depend on nothing.
	const marked = [selectedId, highlightId];
	for (const [id, props] of states) props.selected = marked.includes(id);
});
// The map stays still when a pin is tapped, unless its card or the search box would cover the pin.
let bottom = $state<HTMLElement>();
$effect(() => {
	const pin = selectedPin;
	if (!view || !pin) return;
	const map = view;
	tick().then(() => map.reveal(pin, { top: coveredTop(), bottom: bottom?.offsetHeight ?? 0 }));
});

// The preview card shows the pin's name at once, then the full row once it arrives.
let preview = $state<ComponentProps<typeof PlaceCard>['place'] | null>(null);
$effect(() => {
	const pin = selectedPin;
	preview = null;
	if (!pin) return;
	let stale = false;
	unwrap(
		api.public.communities[':communitySlug'].places[':placeSlug'].$get({
			param: { communitySlug: pin.community.slug, placeSlug: pin.slug },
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
	{#if truncated}<p class="absolute left-3 top-1/2 z-[500] max-w-[60%] rounded-control bg-surface px-3 py-1 text-xs text-ink-muted shadow-md">Too many places to show them all. Search or filter to see the rest.</p>{/if}
	<div bind:this={bottom} class="pointer-events-none absolute inset-x-0 bottom-0 z-[500] flex flex-col gap-3 p-3 pb-5 *:pointer-events-auto">
		{#if view}<IconButton class="self-end" icon="locate" label="Show my location" onclick={showMe} busy={locating} />{/if}
		{@render bar?.()}
		{#if selectedPin}
			<div class="flex items-start overflow-hidden rounded-card border border-line bg-surface shadow-lg">
				<div class="min-w-0 flex-1">
					{#if preview}
						<PlaceCard place={preview} href={placeHref(selectedPin)} />
					{:else}
						<a href={placeHref(selectedPin)} class="flex min-h-16 items-center gap-3 px-3 py-2.5">
							<PlaceTile icon={selectedPin.category.icon} />
							<span class="truncate font-medium">{selectedPin.name}</span>
						</a>
					{/if}
				</div>
				<button type="button" aria-label="Close" onclick={() => (selectedId = null)} class="grid size-11 shrink-0 place-items-center text-ink-muted hover:text-ink"><Icon name="x" class="size-5" /></button>
			</div>
		{/if}
	</div>
	{#if failed}<p class="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-ink-muted">The map could not load. Use the list instead.</p>{/if}
</div>
