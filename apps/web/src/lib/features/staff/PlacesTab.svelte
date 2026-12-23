<script lang="ts">
// Find any place, in any status. The filters live in the URL, so other screens can link to a filtered list.
import { categorySlugs, type PlaceStatus, placeStatuses } from '@tercero/shared';
import { page } from '$app/state';
import { categoryOptions } from '$features/places/category-options.ts';
import PlaceCard from '$features/places/PlaceCard.svelte';
import { debouncedReload, Paged } from '$lib/api/paged.svelte.ts';
import type { Community, PlaceSummary } from '$lib/api/types.ts';
import { setUrlParam, urlText } from '$lib/url/params.svelte.ts';
import { Button, Icon, Input, PagedList, Select } from '$ui';
import { staffApi } from './api.ts';
import { fromHere } from './back.ts';

let { communityId, community }: { communityId?: string; community?: Community } = $props();

const search = urlText('q');
const param = (key: string) => page.url.searchParams.get(key) || undefined;
const filter = $derived({
	communityId,
	q: search.value || undefined,
	category: categorySlugs.find((s) => s === param('category')),
	status: placeStatuses.find((s) => s === param('status')) as PlaceStatus | undefined,
});
const places = new Paged<PlaceSummary>((cursor) => staffApi.places(filter, cursor));
$effect(() => debouncedReload(places, () => JSON.stringify(filter)));

const selects = [
	{
		key: 'status',
		any: 'Any status',
		options: [
			{ value: 'PUBLISHED', label: 'Published' },
			{ value: 'REMOVED', label: 'Removed' },
		],
	},
	{
		key: 'category',
		any: 'Any category',
		options: categoryOptions,
	},
];
</script>

<div class="space-y-3">
	<div class="flex gap-2">
		<Input type="search" placeholder="Find a place" aria-label="Find a place" bind:value={search.value} />
		{#if community}<Button variant="secondary" onclick={() => staffApi.exportCsv(community.id, `${community.slug}-places.csv`)}><Icon name="download" />Export CSV</Button>{/if}
	</div>
	<div class="grid grid-cols-2 gap-2">
		{#each selects as s (s.key)}
			<Select bind:value={() => param(s.key) ?? '', (v) => setUrlParam(s.key, v)} options={s.options} placeholder={s.any} aria-label={s.any} />
		{/each}
	</div>
	<PagedList list={places} divided empty={{ title: 'No places match', body: 'Try another name, or clear the filters.' }} errorTitle="Couldn't load places">
		{#snippet row(p)}<PlaceCard place={p} href="/staff/places/{p.id}?{fromHere(page.url)}" showCommunity={!communityId} />{/snippet}
	</PagedList>
</div>
