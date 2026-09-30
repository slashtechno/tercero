<script lang="ts">
import type * as Leaflet from 'leaflet';
import { onMount } from 'svelte';
import { currentPosition } from '$lib/platform';
import { Button, Icon } from '$ui';
import { loadLeaflet, tileLayer } from './leaflet.ts';

let { value = $bindable({ lat: 0, lng: 0 }) }: { value: { lat: number; lng: number } } = $props();
let el: HTMLDivElement;
let map: Leaflet.Map | undefined;
let marker: Leaflet.Marker | undefined;
let locating = $state(false);

onMount(() => {
	loadLeaflet().then((L) => {
		map = L.map(el, { zoomControl: false }).setView([value.lat, value.lng], 15);
		L.tileLayer(tileLayer.url, { attribution: tileLayer.attribution }).addTo(map);
		const m = L.marker([value.lat, value.lng], {
			draggable: true,
			icon: L.divIcon({ className: 'pin', html: '📍', iconSize: [24, 24] }),
		}).addTo(map);
		m.on('dragend', () => (value = { lat: m.getLatLng().lat, lng: m.getLatLng().lng }));
		map.on('click', (e) => {
			m.setLatLng(e.latlng);
			value = { lat: e.latlng.lat, lng: e.latlng.lng };
		});
		marker = m;
	});
	return () => map?.remove();
});

// Alternative to tapping the map (also the only keyboard/screen-reader path): pin the device's position.
async function useMyLocation() {
	locating = true;
	try {
		value = await currentPosition();
		marker?.setLatLng([value.lat, value.lng]);
		map?.setView([value.lat, value.lng], 17);
	} finally {
		locating = false;
	}
}
</script>

<div bind:this={el} class="h-56 w-full overflow-hidden rounded-xl border border-line"></div>
<div class="mt-1 flex items-center justify-between gap-2">
	<p class="text-xs text-ink-muted">{value.lat.toFixed(5)}, {value.lng.toFixed(5)}</p>
	<Button type="button" size="sm" variant="ghost" loading={locating} onclick={useMyLocation}><Icon name="locate" />Use my location</Button>
</div>
