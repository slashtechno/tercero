<script lang="ts">
import { nearestCommunity } from '@tercero/shared';
import { onMount } from 'svelte';
import { goto } from '$app/navigation';
import { lastCommunity } from '$features/communities/store.ts';
import type { Community } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { plural } from '$lib/format/text.ts';
import { currentPosition } from '$lib/platform';
import { Button, Card, EmptyState, Icon, PageHeader, toasts } from '$ui';

const { data } = $props();
let locating = $state(false);

const followed = $derived(data.communities.filter((c) => me.follows.has(c.id)));
const others = $derived(data.communities.filter((c) => !me.follows.has(c.id)));

onMount(() => {
	const slug = lastCommunity.get();
	if (slug && lastCommunity.claimAutoOpen() && data.communities.some((c) => c.slug === slug))
		goto(`/c/${slug}`, { replaceState: true });
});

async function nearMe() {
	locating = true;
	try {
		const best = nearestCommunity(data.communities, await currentPosition());
		if (!best) return;
		if (!best.inside)
			toasts.push(
				'info',
				`Closest is ${best.community.name}, ${Math.round(best.distanceKm)} km away`,
			);
		goto(`/c/${best.community.slug}`);
	} catch (err) {
		toasts.push('error', err instanceof Error ? err.message : 'Location unavailable');
	} finally {
		locating = false;
	}
}
</script>

<svelte:head>
	<title>Tercero · Find your third space</title>
	<meta name="description" content="Community-curated third spaces: cafés, libraries, parks, and everywhere in between." />
</svelte:head>

<PageHeader title="Tercero" subtitle="Community-curated third spaces: cafés, libraries, parks, and everywhere in between." />

{#snippet list(items: Community[])}
	<div class="grid gap-3">
		{#each items as c (c.id)}
			<Card href="/c/{c.slug}">
				<h2 class="font-medium">{c.name}</h2>
				<p class="text-sm text-ink-muted">{c.description || plural(c._count.places, 'place')}</p>
			</Card>
		{/each}
	</div>
{/snippet}

{#if data.communities.length === 0}
	<EmptyState title="No communities yet" body="An admin needs to create the first community." />
{:else}
	<Button class="mb-5 w-full" variant="secondary" loading={locating} onclick={nearMe}><Icon name="locate" />Find places near me</Button>
	{#if followed.length}
		<h2 class="mb-2 text-sm font-medium text-ink-muted">Following</h2>
		{@render list(followed)}
		<h2 class="mb-2 mt-6 text-sm font-medium text-ink-muted">All communities</h2>
	{/if}
	{@render list(others)}
{/if}
