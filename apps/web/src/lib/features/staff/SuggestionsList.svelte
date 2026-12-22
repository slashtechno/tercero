<script lang="ts">
// Suggestions as a record to look things up in: any status, for one community or one place.
import { page } from '$app/state';
import SuggestionCard from '$features/suggestions/SuggestionCard.svelte';
import { debouncedReload, Paged } from '$lib/api/paged.svelte.ts';
import type { QueueItem } from '$lib/api/types.ts';
import { PagedList, Select } from '$ui';
import { staffApi } from './api.ts';
import { fromHere } from './back.ts';

let { communityId, placeId }: { communityId?: string; placeId?: string } = $props();

const statuses = [
	{ value: 'ALL', label: 'Any status' },
	{ value: 'PENDING', label: 'Waiting' },
	{ value: 'APPROVED', label: 'Approved' },
	{ value: 'REJECTED', label: 'Rejected' },
	{ value: 'WITHDRAWN', label: 'Withdrawn by the member' },
] as const;
let status = $state<(typeof statuses)[number]['value']>('ALL');
const list = new Paged<QueueItem>((cursor) =>
	staffApi.suggestions({ status, communityId, placeId }, cursor),
);
$effect(() => debouncedReload(list, () => [status, communityId, placeId].join()));
</script>

<div class="space-y-3">
	<Select bind:value={status} options={[...statuses]} aria-label="Status" />
	<PagedList {list} divided empty={{ title: 'No suggestions' }} errorTitle="Couldn't load suggestions">
		{#snippet row(s)}<SuggestionCard suggestion={s} showStatus href="/staff/suggestions/{s.id}?{fromHere(page.url)}" />{/snippet}
	</PagedList>
</div>
