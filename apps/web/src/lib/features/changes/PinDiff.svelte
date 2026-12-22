<script lang="ts">
// Where a place is, or how far and which way its pin moves, on a small map.
import { compassDirection, distanceKm, type LatLng } from '@tercero/shared';
import LocationMap from '$features/places/LocationMap.svelte';
import { distanceText } from '$lib/format/distance.ts';

let { before, after, icon = 'pin' }: { before?: LatLng; after: LatLng; icon?: string } = $props();
const moved = $derived(
	before && `Moved ${distanceText(distanceKm(before, after))} ${compassDirection(before, after)}`,
);
</script>

{#if moved}<p class="mb-2">{moved}</p>{/if}
{#key after}<LocationMap at={after} from={before} {icon} label={moved ?? 'Map of the location'} />{/key}
