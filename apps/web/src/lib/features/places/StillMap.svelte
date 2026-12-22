<script lang="ts">
// A still map with one pin: where a place is. With `from`, also where it was before.
// Nothing on it can be tapped (`inert`), so scrolling the page over it works.
import { mount, onMount, unmount } from 'svelte';
import { createMap, type LatLng, type MapView } from '$lib/map';
import MapPin from './MapPin.svelte';

let {
	at,
	from,
	category,
	label,
}: {
	at: LatLng;
	from?: LatLng;
	category: { slug: string; icon: string };
	label: string;
} = $props();
let el: HTMLDivElement;
let view = $state<MapView | null>(null);
let failed = $state(false);

onMount(() => {
	let gone = false;
	createMap(el, { center: at, zoom: 16, zoomControl: false })
		.then((v) => {
			if (gone) v.destroy();
			else view = v;
		})
		.catch(() => {
			failed = true;
		});
	return () => {
		gone = true;
		view?.destroy();
	};
});
$effect(() => {
	if (!view) return;
	const element = document.createElement('div');
	const pin = mount(MapPin, { target: element, props: { category, selected: false } });
	view.setMarkers([{ at, title: label, element, size: 40, onSelect: () => {} }]);
	if (from) view.showMove(from, at);
	else view.setCenter(at, 16, false);
	return () => {
		unmount(pin);
	};
});
</script>

{#if !failed}
	<div role="img" aria-label={label} class="isolate overflow-hidden rounded-card border border-line bg-surface-muted h-44"><div bind:this={el} inert class="size-full"></div></div>
{/if}
