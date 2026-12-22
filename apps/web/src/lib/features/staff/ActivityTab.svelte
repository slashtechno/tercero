<script lang="ts">
// What happened to places lately, and who did it.
import EventLine from '$features/places/EventLine.svelte';
import { eventSummary } from '$features/places/event-summary.ts';
import { debouncedReload, Paged } from '$lib/api/paged.svelte.ts';
import type { StaffEvent } from '$lib/api/types.ts';
import { PagedList } from '$ui';
import { staffApi } from './api.ts';

let { communityId }: { communityId?: string } = $props();
const events = new Paged<StaffEvent>((cursor) => staffApi.events(communityId, cursor));
$effect(() => debouncedReload(events, () => communityId));
</script>

<PagedList list={events} divided empty={{ title: 'Nothing has happened yet' }} errorTitle="Couldn't load activity">
	{#snippet row(e)}<EventLine place={e.place} what={eventSummary(e)} at={e.createdAt} actor={e.actor} />{/snippet}
</PagedList>
