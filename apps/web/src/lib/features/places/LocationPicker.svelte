<script lang="ts">
import { onMount } from 'svelte';
import { createMap, type MapView } from '$lib/map';
import { currentPosition } from '$lib/platform';
import { Button, Icon } from '$ui';

let { value = $bindable({ lat: 0, lng: 0 }) }: { value: { lat: number; lng: number } } = $props();
let el: HTMLDivElement;
let view: MapView | undefined;
let locating = $state(false);

onMount(() => {
	let gone = false;
	createMap(el, { center: value, zoom: 15, zoomControl: false }).then((v) => {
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

// Alternative to tapping the map (also the only keyboard/screen-reader path): pin the device's position.
async function useMyLocation() {
	locating = true;
	try {
		value = await currentPosition();
		view?.setPin(value);
		view?.setCenter(value, 17);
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
