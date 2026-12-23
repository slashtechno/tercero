<script lang="ts">
// Changes to places, newest first: everywhere, in one community, of one place, or by one person.
import type { Paged } from '$lib/api/paged.svelte.ts';
import type { PlaceChange } from '$lib/api/types.ts';
import { PagedList } from '$ui';
import ChangeRow from './ChangeRow.svelte';

let { list, showPlace = true }: { list: Paged<PlaceChange>; showPlace?: boolean } = $props();
</script>

<PagedList {list} divided empty={{ title: 'No changes yet' }} errorTitle="Couldn't load changes">
	{#snippet row(change)}<ChangeRow {change} {showPlace} />{/snippet}
</PagedList>
