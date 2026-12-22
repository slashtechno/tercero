<script lang="ts">
// Suggestions with one status, or all of them, for one community or one place. Newest first.
import type { SuggestionStatus } from '@tercero/shared';
import { page } from '$app/state';
import SuggestionCard from '$features/suggestions/SuggestionCard.svelte';
import { debouncedReload, Paged } from '$lib/api/paged.svelte.ts';
import type { QueueItem } from '$lib/api/types.ts';
import { PagedList } from '$ui';
import { staffApi } from './api.ts';
import { fromHere } from './back.ts';

let {
	communityId,
	placeId,
	status = 'ALL',
}: { communityId?: string; placeId?: string; status?: SuggestionStatus | 'ALL' } = $props();

const list = new Paged<QueueItem>((cursor) =>
	staffApi.suggestions({ status, communityId, placeId }, cursor),
);
$effect(() => debouncedReload(list, () => [status, communityId, placeId].join()));
</script>

<PagedList {list} divided empty={{ title: 'No suggestions here' }} errorTitle="Couldn't load suggestions">
	{#snippet row(s)}<SuggestionCard suggestion={s} href="/staff/suggestions/{s.id}?{fromHere(page.url)}" />{/snippet}
</PagedList>
