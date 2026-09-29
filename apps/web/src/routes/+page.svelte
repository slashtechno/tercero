<script lang="ts">
import { onMount } from 'svelte';
import { goto } from '$app/navigation';
import { lastCommunity } from '$features/communities/store.ts';
import { Card, EmptyState, PageHeader } from '$ui';

const { data } = $props();

onMount(() => {
	const slug = lastCommunity.get();
	if (slug && data.communities.some((c) => c.slug === slug))
		goto(`/c/${slug}`, { replaceState: true });
});
</script>

<svelte:head><title>Tercero · Find your third space</title></svelte:head>

<PageHeader title="Tercero" subtitle="Community-curated third spaces: cafés, libraries, parks, and everywhere in between." />

{#if data.communities.length === 0}
	<EmptyState title="No communities yet" body="An admin needs to create the first community." />
{:else}
	<div class="grid gap-3">
		{#each data.communities as c (c.id)}
			<Card href="/c/{c.slug}">
				<h2 class="font-medium">{c.name}</h2>
				<p class="text-sm text-ink-muted">{c.description || `${c._count.places} places`}</p>
			</Card>
		{/each}
	</div>
{/if}
