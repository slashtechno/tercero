<script lang="ts">
import MapScreen from '$features/map/MapScreen.svelte';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';

const { data } = $props();
let screen: MapScreen;
export const snapshot = {
	capture: () => screen.capture(),
	restore: (saved: ReturnType<MapScreen['capture']>) => screen.restore(saved),
};
</script>

<Seo title={pageTitle('Map')} path="/map" />

<h1 class="sr-only">Places</h1>
<MapScreen bind:this={screen} {...data} />
