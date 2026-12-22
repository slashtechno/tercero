<script lang="ts">
// Every city to choose from: followed ones first, then the ones with most places. Used by the city page and the switcher.
import type { Community } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { EmptyState, Input, List } from '$ui';
import CommunityRow from './CommunityRow.svelte';
import NearMeButton from './NearMeButton.svelte';

let {
	communities,
	current,
	onpick,
}: { communities: Community[]; current?: string; onpick?: () => void } = $props();

/** Below this many cities, reading the list is faster than typing in a search box. */
const SEARCH_FROM = 8;
let q = $state('');
const matches = $derived(
	communities
		.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()))
		.toSorted((a, b) => Number(me.follows.has(b.id)) - Number(me.follows.has(a.id))),
);
</script>

<div class="space-y-3">
	<NearMeButton {communities} ondone={onpick} class="w-full" />
	{#if communities.length >= SEARCH_FROM}
		<Input type="search" placeholder="Search cities" aria-label="Search cities" bind:value={q} />
	{/if}
	{#if matches.length === 0}
		<EmptyState title="No city with that name" body="Try one nearby, or use your location." />
	{:else}
		<List>{#each matches as c (c.id)}<li><CommunityRow community={c} current={c.slug === current} onclick={onpick} /></li>{/each}</List>
	{/if}
</div>
