<script lang="ts">
import { home } from '$features/communities/home.ts';
import CityScreen from '$features/map/CityScreen.svelte';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';

const { data } = $props();
const c = $derived(data.community);
let screen = $state<CityScreen>();
$effect(() => home.set(c.slug));
// Back from a place page, the map keeps its view and the open card.
export const snapshot = {
	capture: () => screen?.capture(),
	restore: (saved?: ReturnType<CityScreen['capture']>) => saved && screen?.restore(saved),
};
</script>

<Seo title={pageTitle(`Third places in ${c.name}`)} description={c.description || `Third places in ${c.name}: cafés, libraries and parks, with hours, Wi-Fi and outlets.`} path="/c/{c.slug}" card="/c/{c.slug}/share.png" />

<CityScreen bind:this={screen} {...data} />
