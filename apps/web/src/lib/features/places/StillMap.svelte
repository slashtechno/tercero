<script lang="ts">
// A still map: where one place is, or all the places of a city. With `from`, also where the pin was before.
// Nothing on it can be tapped (`inert`), so scrolling the page over it works, and it can sit inside a link.
import { mount, onMount, unmount } from 'svelte';
import { type Bounds, createMap, type LatLng, type MapView } from '$lib/map';
import MapPin from './MapPin.svelte';

type Category = { slug: string; icon: string };
let {
	pins,
	area,
	from,
	label,
	class: size = 'h-44',
}: {
	pins: (LatLng & { category: Category })[];
	/** What to show. Without it, the first pin close up. */
	area?: Bounds;
	from?: LatLng;
	label: string;
	/** The height of the map. */
	class?: string;
} = $props();
let el: HTMLDivElement;
let view = $state<MapView | null>(null);
let failed = $state(false);

onMount(() => {
	let gone = false;
	createMap(el, { center: pins[0] ?? { lat: 0, lng: 0 }, zoom: 16, zoomControl: false })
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
	const mounted: Record<string, unknown>[] = [];
	view.setMarkers(
		pins.map((p) => {
			const element = document.createElement('div');
			mounted.push(
				mount(MapPin, { target: element, props: { category: p.category, selected: false } }),
			);
			return { at: p, title: label, element, size: 40, onSelect: () => {} };
		}),
	);
	const [first] = pins;
	if (area) view.show(area, () => 0, false);
	else if (from && first) view.showMove(from, first);
	else if (first) view.setCenter(first, 16, false);
	return () => {
		for (const m of mounted) unmount(m);
	};
});
</script>

{#if !failed}
	<div role="img" aria-label={label} class="isolate overflow-hidden rounded-card border border-line bg-surface-muted {size}"><div bind:this={el} inert class="size-full"></div></div>
{/if}
