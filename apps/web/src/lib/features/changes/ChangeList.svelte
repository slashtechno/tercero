<script lang="ts">
// Changes to places, newest first: everywhere, in one community, of one place, or by one person.

import { loadTaxonomy } from '$features/places/taxonomy.ts';
import { Loaded } from '$lib/api/loaded.svelte.ts';
import type { Paged } from '$lib/api/paged.svelte.ts';
import type { PlaceChange } from '$lib/api/types.ts';
import { PagedList } from '$ui';
import ChangeRow from './ChangeRow.svelte';

let { list, showPlace = true }: { list: Paged<PlaceChange>; showPlace?: boolean } = $props();
// Names for the categories and tags in a change. Until they arrive (or if they fail) the slugs show.
const taxonomy = new Loaded(loadTaxonomy);
$effect(() => {
	taxonomy.reload();
});
</script>

<PagedList {list} divided empty={{ title: 'No changes yet' }} errorTitle="Couldn't load changes">
	{#snippet row(change)}<ChangeRow {change} {showPlace} categories={taxonomy.value?.categories ?? []} tags={taxonomy.value?.tags ?? []} />{/snippet}
</PagedList>
