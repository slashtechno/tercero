<script lang="ts">
// The dialog to ask for a city. One per app, in the root layout, so that it can open again after sign-in.
import { communityAt, shortCityName } from '@tercero/shared';
import { onMount } from 'svelte';
import { goto } from '$app/navigation';
import AddressSearch from '$features/places/AddressSearch.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { gated } from '$lib/auth';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { type GeocodeResult, searchCity } from '$lib/map';
import { Note, Sheet, toasts } from '$ui';
import { cityRequest } from './city-request.svelte.ts';
import { loadCommunities } from './load.ts';

/** The city they asked for last. */
let asked = $state('');
const busy = new Busy();

const start = gated('city', async () => {
	asked = '';
	cityRequest.open = true;
});
onMount(() => {
	cityRequest.start = start;
});

const ask = ({ label, lat, lng }: GeocodeResult) =>
	busy.run(async () => {
		const covering = communityAt(await loadCommunities(fetch), { lat, lng });
		if (covering) {
			cityRequest.open = false;
			toasts.push('info', `${shortCityName(label)} is here already.`);
			await goto(`/c/${covering.slug}`);
			return;
		}
		await unwrap(api.me['city-requests'].$post({ json: { name: label, lat, lng } }));
		asked = shortCityName(label);
	});
</script>

<Sheet bind:open={cityRequest.open} title="Ask for a city" focusField>
	<p class="mb-3 text-sm text-ink-muted">Requests help us choose which city to add next.</p>
	<AddressSearch label="Search for your city" placeholder="City or town" find={searchCity} onchoose={ask} disabled={busy.now} nothing="No city found. Check the spelling, or add the state or country." />
	{#if asked}<div class="mt-3" role="status"><Note>You asked for {asked}. If it's added, you get a message in your inbox.</Note></div>{/if}
</Sheet>
