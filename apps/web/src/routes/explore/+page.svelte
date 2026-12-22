<script lang="ts">
import CityList from '$features/communities/CityList.svelte';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { EmptyState, PageHeader } from '$ui';

const { data } = $props();
</script>

<Seo title={pageTitle('Choose a city')} path="/explore" />

<PageHeader title="Choose a city" />
{#if data.communities.length === 0}
	<EmptyState title="No cities yet" body="An admin adds the first one." />
{:else}
	<CityList communities={data.communities} />
{/if}
