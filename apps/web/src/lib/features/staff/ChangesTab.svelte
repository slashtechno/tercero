<script lang="ts">
// The record: every change made to places, by staff or through a suggestion, and the suggestions that were turned down.
// The choice lives in the URL (`?show=`), so Back returns to it.
import { type PlaceEventKind, placeEventKinds } from '@tercero/shared';
import { page } from '$app/state';
import ChangeList from '$features/changes/ChangeList.svelte';
import { debouncedReload, Paged } from '$lib/api/paged.svelte.ts';
import type { PlaceChange } from '$lib/api/types.ts';
import { setUrlParam } from '$lib/url/params.svelte.ts';
import { Select } from '$ui';
import { staffApi } from './api.ts';
import SuggestionsList from './SuggestionsList.svelte';

let { communityId }: { communityId?: string } = $props();

const options = [
	{ value: 'CREATED', label: 'Places added' },
	{ value: 'UPDATED', label: 'Edits' },
	{ value: 'STATUS_CHANGED', label: 'Closed, archived or published again' },
	{ value: 'MERGED', label: 'Merges' },
	{ value: 'REJECTED', label: 'Rejected suggestions' },
	{ value: 'WITHDRAWN', label: 'Withdrawn suggestions' },
];
const show = $derived(page.url.searchParams.get('show') ?? '');
const turnedDown = $derived(show === 'REJECTED' || show === 'WITHDRAWN' ? show : undefined);
const kind = $derived(placeEventKinds.find((k) => k === show) as PlaceEventKind | undefined);

const changes = new Paged<PlaceChange>((cursor) => staffApi.changes({ communityId, kind }, cursor));
$effect(() => debouncedReload(changes, () => [communityId, kind].join()));
</script>

<div class="space-y-3">
	<Select bind:value={() => show, (v) => setUrlParam('show', v)} {options} placeholder="All changes" aria-label="Show" />
	{#if turnedDown}<SuggestionsList {communityId} status={turnedDown} />{:else}<ChangeList list={changes} />{/if}
</div>
