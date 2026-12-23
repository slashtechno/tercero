<script lang="ts">
// Where something is: search for it, tap the map, drag the pin, or use the device location. All of them move the pin.
// With `address`, the picker keeps the address of the pin too, so a place has one location and not two answers to keep
// in step. With `radiusKm` it draws the area around the pin (a community's center).
import { distanceKm, type LatLng, parseLatLng } from '@tercero/shared';
import { onMount } from 'svelte';
import { addressAt, createMap, type GeocodeResult, type MapView, searchAddress } from '$lib/map';
import { currentPosition } from '$lib/platform';
import { Button, Icon, Input, toasts } from '$ui';

let {
	value = $bindable({ lat: 0, lng: 0 }),
	address = $bindable(),
	looking = $bindable(false),
	radiusKm,
	onchoose,
}: {
	value: LatLng;
	/** The street address of the pin. Leave it out when only the point matters. */
	address?: string;
	/** True while the address of a new pin is on its way. A form waits for it, or it would save the old one. */
	looking?: boolean;
	radiusKm?: number;
	/** Called with the search result that someone picks. */
	onchoose?: (result: GeocodeResult) => void;
} = $props();
let el: HTMLDivElement;
let view = $state<MapView>();
let query = $state('');
let results = $state<GeocodeResult[]>([]);
let busy = $state<'search' | 'locate'>();
let editing = $state(false);
// A community is a whole area, so zoom out; a single place needs street level.
const focusZoom = $derived(radiusKm ? 11 : 17);

onMount(() => {
	let gone = false;
	createMap(el, { center: value, zoom: focusZoom, zoomControl: false }).then((v) => {
		if (gone) return v.destroy();
		v.setPin(value);
		v.onPick(pinTo);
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

/** A smaller move only puts the pin on the right door: the address stays. */
const NUDGE_KM = 0.05;
/** Counts changes, so an address that arrives after a newer move or an edit is dropped. */
let changes = 0;

function edit() {
	changes++;
	looking = false;
	editing = true;
}

/** Moves the pin and reads the address there. */
async function pinTo(at: LatLng) {
	const nudged = distanceKm(value, at) < NUDGE_KM;
	value = { lat: at.lat, lng: at.lng };
	if (address === undefined || (address && nudged)) return;
	editing = false;
	const change = ++changes;
	looking = true;
	const found = await addressAt(at).catch(() => null);
	if (change !== changes) return;
	looking = false;
	if (found) {
		address = found;
		return;
	}
	// Nothing found there (a park), or the service is down. Never blank what is known; let the person decide.
	edit();
	toasts.push('info', 'No address found at the pin. Check the address, or type one.');
}

function show() {
	view?.setPin(value);
	view?.setCenter(value, focusZoom);
	results = [];
}

/** A search result already knows its address, so there is nothing to look up. */
function choose(r: GeocodeResult) {
	changes++;
	looking = false;
	value = { lat: r.lat, lng: r.lng };
	if (address !== undefined) address = r.address;
	editing = false;
	show();
	onchoose?.(r);
}

async function run(kind: 'search' | 'locate', failed: string, work: () => Promise<void>) {
	busy = kind;
	try {
		await work();
	} catch (err) {
		toasts.fail(err, failed);
	} finally {
		busy = undefined;
	}
}

const find = () =>
	run('search', 'Search failed', async () => {
		const text = query.trim();
		if (!text) return;
		const point = parseLatLng(text);
		if (point) {
			pinTo(point);
			show();
			return;
		}
		results = await searchAddress(text, radiusKm ? undefined : value);
		if (results.length === 0)
			toasts.push('info', 'Nothing found. Include the city in your search, or tap the map.');
	});

const useMyLocation = () =>
	run('locate', 'Location unavailable', async () => {
		pinTo(await currentPosition());
		show();
	});
</script>

<div class="flex gap-2">
	<Input
		bind:value={query}
		type="search"
		placeholder={radiusKm ? 'City or area' : 'Business name, address or city'}
		aria-label="Search for the location"
		onkeydown={(e: KeyboardEvent) => {
			if (e.key === 'Enter') {
				e.preventDefault();
				if (!busy) find();
			}
		}}
	/>
	<Button variant="secondary" loading={busy === 'search'} disabled={!!busy} onclick={find}>Find</Button>
	<Button variant="secondary" aria-label="Use my location" title="Use my location" loading={busy === 'locate'} disabled={!!busy} onclick={useMyLocation}>{#if busy !== 'locate'}<Icon name="locate" />{/if}</Button>
</div>
<!-- Even one match waits for a tap: it may be the shop with the same name in another city. -->
{#if results.length}
	<ul class="mt-2 divide-y divide-line overflow-hidden rounded-control border border-line bg-surface text-sm">
		{#each results as r, i (i)}
			<li><button type="button" class="block min-h-11 w-full px-3 py-2 text-left hover:bg-canvas" onclick={() => choose(r)}>{r.label}</button></li>
		{/each}
	</ul>
{/if}
<div bind:this={el} class="mt-2 h-64 w-full overflow-hidden rounded-control border border-line"></div>
<div class="mt-2 flex items-center gap-x-1">
	{#if address === undefined}
		<p class="flex-1 text-xs text-ink-muted">{value.lat.toFixed(5)}, {value.lng.toFixed(5)}</p>
	{:else if editing}
		<Input bind:value={address} aria-label="Address" placeholder="Address at the pin" class="flex-1" />
	{:else}
		<p class="flex-1 text-sm {address ? '' : 'text-ink-muted'}">{looking ? 'Looking up the address…' : address || 'No address yet'}</p>
		{#if !address && !looking}<Button size="sm" variant="ghost" onclick={() => pinTo(value)}>Look up</Button>{/if}
		<Button size="sm" variant="ghost" aria-label="Edit address" onclick={edit}>Edit</Button>
	{/if}
</div>
