<script lang="ts">
// Find any place, in any status. The filters live in the URL, so other screens can link to a filtered list.
import { type PlaceStatus, placeStatuses } from '@tercero/shared';
import { page } from '$app/state';
import PlaceCard from '$features/places/PlaceCard.svelte';
import { loadTaxonomy } from '$features/places/taxonomy.ts';
import { Loaded } from '$lib/api/loaded.svelte.ts';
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
	category: param('category'),
	tag: param('tag'),
	status: placeStatuses.find((s) => s === param('status')) as PlaceStatus | undefined,
});
const places = new Paged<PlaceSummary>((cursor) => staffApi.places(filter, cursor));
$effect(() => debouncedReload(places, () => JSON.stringify(filter)));

const taxonomy = new Loaded(loadTaxonomy);
$effect(() => {
	taxonomy.reload();
});
const names = (list?: { slug: string; name: string }[]) =>
	(list ?? []).map((x) => ({ value: x.slug, label: x.name }));
const selects = $derived([
	{
		key: 'status',
		any: 'Any status',
		options: [
			{ value: 'PUBLISHED', label: 'Published' },
			{ value: 'CLOSED', label: 'Closed' },
			{ value: 'ARCHIVED', label: 'Archived' },
		],
	},
	{ key: 'category', any: 'Any category', options: names(taxonomy.value?.categories) },
	{ key: 'tag', any: 'Any tag', options: names(taxonomy.value?.tags) },
]);
</script>

<div class="space-y-3">
	<div class="flex gap-2">
		<Input type="search" placeholder="Find a place" aria-label="Find a place" bind:value={search.value} />
		{#if community}<Button variant="secondary" onclick={() => staffApi.exportCsv(community.id, `${community.slug}-places.csv`)}><Icon name="download" />Export CSV</Button>{/if}
	</div>
	<div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
		{#each selects as s (s.key)}
			<Select bind:value={() => param(s.key) ?? '', (v) => setUrlParam(s.key, v)} options={s.options} placeholder={s.any} aria-label={s.any} class="last:col-span-2 sm:last:col-span-1" />
		{/each}
	</div>
	<PagedList list={places} divided empty={{ title: 'No places match', body: 'Try another name, or clear the filters.' }} errorTitle="Couldn't load places">
		{#snippet row(p)}<PlaceCard place={p} href="/staff/places/{p.id}?{fromHere(page.url)}" showCommunity={!communityId} />{/snippet}
	</PagedList>
</div>
