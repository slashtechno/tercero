<script lang="ts">
import type * as Leaflet from 'leaflet';
import { onMount } from 'svelte';
import type { PlaceSummary } from '$lib/api/types.ts';
import { loadLeaflet, tileLayer } from './leaflet.ts';

let {
	places,
	center,
	hrefFor,
}: {
	places: PlaceSummary[];
	center: { lat: number; lng: number };
	hrefFor: (p: PlaceSummary) => string;
} = $props();
let el: HTMLDivElement;
let L = $state<typeof Leaflet | null>(null);
let layer = $state<Leaflet.LayerGroup | null>(null);

onMount(() => {
	let map: Leaflet.Map | undefined;
	loadLeaflet().then((lib) => {
		map = lib.map(el).setView([center.lat, center.lng], 13);
		lib.tileLayer(tileLayer.url, { attribution: tileLayer.attribution }).addTo(map);
		layer = lib.layerGroup().addTo(map);
		L = lib;
	});
	return () => map?.remove();
});

// Re-render markers whenever the filtered list changes.
$effect(() => {
	if (!L || !layer) return;
	layer.clearLayers();
	for (const p of places) {
		L.marker([p.lat, p.lng])
			.bindPopup(`<a href="${hrefFor(p)}"><b>${p.name}</b></a><br>${p.category.name}`)
			.addTo(layer);
	}
});
</script>

<div bind:this={el} class="h-[60dvh] w-full overflow-hidden rounded-card border border-line"></div>
