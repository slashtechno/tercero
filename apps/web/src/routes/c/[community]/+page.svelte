<script lang="ts">
import MapScreen from '$features/map/MapScreen.svelte';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';

const { data } = $props();
const city = $derived(data.community);
let screen = $state<MapScreen>();
export const snapshot = {
	capture: () => screen?.capture(),
	restore: (saved: ReturnType<MapScreen['capture']>) => screen?.restore(saved),
};
</script>

<Seo title={pageTitle(city.name)} description={city.description || `Cafés, libraries and parks in ${city.name}, with hours, Wi-Fi and outlets.`} path="/c/{city.slug}" />

<h1 class="sr-only">Places in {city.name}</h1>
<!-- Another city is another screen: it opens on its own places. -->
{#key city.id}<MapScreen bind:this={screen} {city} communities={data.communities} offer={data.offer} pins={data.pins} truncated={data.truncated} query={data.query} seed={data.seed} />{/key}
