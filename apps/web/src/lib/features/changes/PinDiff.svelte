<script lang="ts">
// Where a place is, or how far and which way its pin moves, on a small map.
import { compassDirection, distanceKm, type LatLng } from '@tercero/shared';
import StillMap from '$features/places/StillMap.svelte';
import { distanceText } from '$lib/format/distance.ts';

let {
	before,
	after,
	category = { slug: 'other', icon: 'pin' },
}: { before?: LatLng; after: LatLng; category?: { slug: string; icon: string } } = $props();
const moved = $derived(
	before && `Moved ${distanceText(distanceKm(before, after))} ${compassDirection(before, after)}`,
);
</script>

{#if moved}<p class="mb-2">{moved}</p>{/if}
{#key after}<StillMap pins={[{ ...after, category }]} from={before} label={moved ?? 'Map of the location'} />{/key}
