<script lang="ts">
import CityScreen from '$features/map/CityScreen.svelte';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';

const { data } = $props();
const c = $derived(data.community);
let screen = $state<CityScreen>();
// Back from a place page, the map keeps its view and the open card.
export const snapshot = {
	capture: () => screen?.capture(),
	restore: (saved?: ReturnType<CityScreen['capture']>) => saved && screen?.restore(saved),
};
</script>

<Seo title={pageTitle(c.name)} description={c.description || `Cafés, libraries and parks in ${c.name}, with hours, Wi-Fi and outlets.`} path="/c/{c.slug}" />

{#key c.id}<CityScreen bind:this={screen} {...data} />{/key}
