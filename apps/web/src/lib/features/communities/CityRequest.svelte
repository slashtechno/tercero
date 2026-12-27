<script lang="ts">
// The dialog to ask for a city. One per app, in the root layout, so that a link can open it over any page.
import { communityAt, shortCityName } from '@tercero/shared';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import AddressSearch from '$features/places/AddressSearch.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { SignInGate, session } from '$lib/auth';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { type GeocodeResult, searchCity } from '$lib/map';
import { setUrlParam } from '$lib/url/params.svelte.ts';
import { Loading, Note, Sheet, toasts } from '$ui';
import { loadCommunities } from './load.ts';
import { REQUEST_PARAM } from './request-link.ts';

/** The city they asked for last. */
let asked = $state('');
const busy = new Busy();

const open = $derived(page.url.searchParams.has(REQUEST_PARAM));
function close() {
	asked = '';
	setUrlParam(REQUEST_PARAM, '');
}

const ask = ({ label, lat, lng }: GeocodeResult) =>
	busy.run(async () => {
		const covering = communityAt(await loadCommunities(fetch), { lat, lng });
		if (covering) {
			toasts.push('info', `${shortCityName(label)} is here already.`);
			await goto(`/c/${covering.slug}`);
			return;
		}
		await unwrap(api.me['city-requests'].$post({ json: { name: label, lat, lng } }));
		asked = shortCityName(label);
	});
</script>

<Sheet bind:open={() => open, (next) => next || close()} title="Ask for a city" focusField>
	<p class="mb-3 text-sm text-ink-muted">Requests help us choose which city to add next.</p>
	{#if session.signedIn}
		<AddressSearch label="Search for your city" placeholder="City or town" find={searchCity} onchoose={ask} disabled={busy.now} nothing="No city found. Check the spelling, or add the state or country." />
		{#if asked}<div class="mt-3" role="status"><Note>You asked for {asked}. If it's added, you get a message in your inbox.</Note></div>{/if}
	{:else if session.status === 'loading'}<Loading />
	{:else}<SignInGate reason="city" />{/if}
</Sheet>
