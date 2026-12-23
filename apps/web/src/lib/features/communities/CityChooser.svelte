<script lang="ts">
// Choose a city: the ones with the most places, and a search for the rest when there are more.
import type { Community } from '$lib/api/types.ts';
import { Input, List, TextLink } from '$ui';
import CityLink from './CityLink.svelte';
import { citiesNamed } from './named.ts';

const SHOWN = 5;
let {
	cities,
	places,
	search = '',
}: {
	cities: Community[];
	/** How many places a city has (or how many match). */
	places: (city: Community) => number;
	/** Filters to keep. */
	search?: string;
} = $props();
const searchable = $derived(cities.length > SHOWN);
let typed = $state('');
const found = $derived(citiesNamed(cities, typed).sort((a, b) => places(b) - places(a)));
const shown = $derived(found.slice(0, SHOWN));
</script>

<!-- Tall enough for every row, so the search box stays where it is while the list gets shorter. -->
<div class="space-y-3 {searchable ? 'min-h-80' : ''}">
	{#if searchable}<Input type="search" placeholder="Search {cities.length} cities" aria-label="Search cities" bind:value={typed} />{/if}
	{#if shown.length}
		<List>{#each shown as c (c.id)}<li><CityLink city={c} places={places(c)} {search} /></li>{/each}</List>
		{#if found.length > SHOWN}<p class="text-sm text-ink-muted">Showing {SHOWN} of {found.length} cities</p>{/if}
	{:else}
		<p class="text-sm text-ink-muted">No city with that name yet.</p>
	{/if}
	<p class="text-sm text-ink-muted">Not here yet? <TextLink href="/request-city">Ask for your city</TextLink></p>
</div>
