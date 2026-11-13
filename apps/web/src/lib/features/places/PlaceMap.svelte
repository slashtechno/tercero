<script lang="ts">
import { onMount } from 'svelte';
import type { PlaceSummary } from '$lib/api/types.ts';
import { createMap, type MapView } from '$lib/map';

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
let view = $state<MapView | null>(null);

onMount(() => {
	let gone = false;
	createMap(el, { center, zoom: 13 }).then((v) => {
		if (gone) v.destroy();
		else view = v;
	});
	return () => {
		gone = true;
		view?.destroy();
	};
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

// Re-render markers whenever the filtered list changes.
$effect(() => {
	view?.setMarkers(
		places.map((p) => ({ at: { lat: p.lat, lng: p.lng }, title: p.name, popup: popup(p) })),
	);
});
</script>

<div bind:this={el} class="h-[60dvh] w-full overflow-hidden rounded-card border border-line"></div>
