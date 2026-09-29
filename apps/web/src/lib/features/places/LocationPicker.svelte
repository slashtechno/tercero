<script lang="ts">
import type * as Leaflet from 'leaflet';
import { onMount } from 'svelte';
import { loadLeaflet, tileLayer } from './leaflet.ts';

let { value = $bindable({ lat: 0, lng: 0 }) }: { value: { lat: number; lng: number } } = $props();
let el: HTMLDivElement;

onMount(() => {
	let map: Leaflet.Map | undefined;
	loadLeaflet().then((L) => {
		map = L.map(el, { zoomControl: false }).setView([value.lat, value.lng], 15);
		L.tileLayer(tileLayer.url, { attribution: tileLayer.attribution }).addTo(map);
		const marker = L.marker([value.lat, value.lng], {
			draggable: true,
			icon: L.divIcon({ className: 'pin', html: '📍', iconSize: [24, 24] }),
		}).addTo(map);
		marker.on(
			'dragend',
			() => (value = { lat: marker.getLatLng().lat, lng: marker.getLatLng().lng }),
		);
		map.on('click', (e) => {
			marker.setLatLng(e.latlng);
			value = { lat: e.latlng.lat, lng: e.latlng.lng };
		});
	});
	return () => map?.remove();
});
</script>

<div bind:this={el} class="h-56 w-full overflow-hidden rounded-xl border border-line"></div>
<p class="mt-1 text-xs text-ink-muted">{value.lat.toFixed(5)}, {value.lng.toFixed(5)}</p>
