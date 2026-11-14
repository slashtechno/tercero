<script lang="ts">
// Pick a point: search a city or address, type coordinates, tap the map, drag the pin, or use the device location.
// With `radiusKm` it also draws the area around the pin (used for a community's center).
import { parseLatLng } from '@tercero/shared';
import { onMount } from 'svelte';
import { createMap, type GeocodeResult, type MapView, searchAddress } from '$lib/map';
import { currentPosition } from '$lib/platform';
import { Button, Icon, Input, toasts } from '$ui';

let {
	value = $bindable({ lat: 0, lng: 0 }),
	query = $bindable(''),
	placeholder = 'City, address, or coordinates',
	radiusKm,
}: {
	value: { lat: number; lng: number };
	/** The search box text. A parent can bind it, e.g. to keep the chosen result as a place's address. */
	query?: string;
	placeholder?: string;
	radiusKm?: number;
} = $props();
let el: HTMLDivElement;
let view = $state<MapView>();
let locating = $state(false);
let searching = $state(false);
let results = $state<GeocodeResult[]>([]);
// A community is a whole area, so zoom out; a single place needs street level.
const focusZoom = $derived(radiusKm ? 11 : 17);

onMount(() => {
	let gone = false;
	createMap(el, { center: value, zoom: focusZoom, zoomControl: false }).then((v) => {
		if (gone) return v.destroy();
		v.setPin(value);
		v.onPick((at) => (value = at));
		view = v;
	});
	return () => {
		gone = true;
		view?.destroy();
	};
});

$effect(() => {
	view?.setCircle(radiusKm ?? null);
});

function moveTo(at: { lat: number; lng: number }, label?: string) {
	if (label !== undefined) query = label;
	value = { lat: at.lat, lng: at.lng };
	view?.setPin(value);
	view?.setCenter(value, focusZoom);
	results = [];
}

/** Coordinates move the pin straight away. Anything else is an address search. */
async function find() {
	const text = query.trim();
	if (!text) return;
	const point = parseLatLng(text);
	if (point) return moveTo(point, '');
	searching = true;
	try {
		results = await searchAddress(text);
		if (results.length === 1 && results[0]) moveTo(results[0], results[0].label);
		else if (results.length === 0)
			toasts.push('info', 'Nothing found. Try a bigger area, or type coordinates.');
	} catch (err) {
		toasts.push('error', err instanceof Error ? err.message : 'Search failed');
	} finally {
		searching = false;
	}
}

async function useMyLocation() {
	locating = true;
	try {
		moveTo(await currentPosition());
	} catch (err) {
		toasts.push('error', err instanceof Error ? err.message : 'Location unavailable');
	} finally {
		locating = false;
	}
}
</script>

<div class="flex gap-2">
	<Input
		bind:value={query}
		type="search"
		{placeholder}
		aria-label="Search for a place, or type latitude and longitude"
		onkeydown={(e: KeyboardEvent) => {
			if (e.key === 'Enter') {
				e.preventDefault();
				find();
			}
		}}
	/>
	<Button type="button" variant="secondary" loading={searching} onclick={find}>Find</Button>
</div>
{#if results.length > 1}
	<ul class="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface text-sm">
		{#each results as r (`${r.lat},${r.lng}`)}
			<li><button type="button" class="block min-h-11 w-full px-3 py-2 text-left hover:bg-canvas" onclick={() => moveTo(r, r.label)}>{r.label}</button></li>
		{/each}
	</ul>
{/if}
<div bind:this={el} class="mt-2 h-64 w-full overflow-hidden rounded-xl border border-line"></div>
<div class="mt-1 flex items-center justify-between gap-2">
	<p class="text-xs text-ink-muted">{value.lat.toFixed(5)}, {value.lng.toFixed(5)}</p>
	<Button type="button" size="sm" variant="ghost" loading={locating} onclick={useMyLocation}><Icon name="locate" />Use my location</Button>
</div>
