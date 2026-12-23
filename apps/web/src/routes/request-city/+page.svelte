<script lang="ts">
import { communityAt, shortCityName } from '@tercero/shared';
import { goto } from '$app/navigation';
import AddressSearch from '$features/places/AddressSearch.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { RequireRole } from '$lib/auth';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { type GeocodeResult, searchCity } from '$lib/map';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { Note, PageHeader, toasts } from '$ui';

const { data } = $props();
/** The city they asked for last. */
let asked = $state('');
const busy = new Busy();

async function ask({ label, lat, lng }: GeocodeResult) {
	const covering = communityAt(data.communities, { lat, lng });
	if (covering) {
		toasts.push('info', `${shortCityName(label)} is here already.`);
		await goto(`/c/${covering.slug}`);
		return;
	}
	await busy.run(async () => {
		await unwrap(api.me['city-requests'].$post({ json: { name: label, lat, lng } }));
		asked = shortCityName(label);
	});
}
</script>

<Seo title={pageTitle('Ask for a city')} noindex />

<PageHeader title="Ask for a city" subtitle="Requests help us choose which city to add next." back="/c" />

<RequireRole role="MEMBER" reason="city">
	<AddressSearch label="Search for your city" placeholder="City or town" find={searchCity} onchoose={ask} disabled={busy.now} nothing="No city found. Check the spelling, or add the state or country." />
	{#if asked}<div class="mt-3" role="status"><Note>You asked for {asked}. If it's added, you get a message in your inbox.</Note></div>{/if}
</RequireRole>
