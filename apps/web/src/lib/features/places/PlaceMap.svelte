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
let map: Leaflet.Map | undefined;
let L = $state<typeof Leaflet | null>(null);
let layer = $state<Leaflet.LayerGroup | null>(null);

onMount(() => {
	loadLeaflet().then((lib) => {
		map = lib.map(el).setView([center.lat, center.lng], 13);
		lib.tileLayer(tileLayer.url, { attribution: tileLayer.attribution }).addTo(map);
		layer = lib.layerGroup().addTo(map);
		L = lib;
	});
	return () => map?.remove();
});

// Popups are DOM nodes with textContent: place names are user-submitted, never HTML.
function popup(p: PlaceSummary) {
	const link = Object.assign(document.createElement('a'), {
		href: hrefFor(p),
		textContent: p.name,
	});
	link.className = 'font-medium';
	const box = document.createElement('div');
	box.append(link, document.createElement('br'), p.category.name);
	return box;
}

// Re-render markers whenever the filtered list changes, and frame them.
$effect(() => {
	if (!L || !layer || !map) return;
	layer.clearLayers();
	// A styled div instead of Leaflet's default PNG marker, whose image path breaks in bundled builds.
	const icon = L.divIcon({
		className: '',
		html: '<span class="block size-4 rounded-full border-2 border-white bg-brand shadow"></span>',
		iconSize: [16, 16],
	});
	for (const p of places)
		L.marker([p.lat, p.lng], { icon, title: p.name }).bindPopup(popup(p)).addTo(layer);
	if (places.length)
		map.fitBounds(L.latLngBounds(places.map((p) => [p.lat, p.lng])), {
			padding: [24, 24],
			maxZoom: 16,
		});
});
</script>

<div bind:this={el} class="h-[60dvh] w-full overflow-hidden rounded-card border border-line"></div>
