<script lang="ts">
import { nearestCommunity } from '@tercero/shared';
import { goto } from '$app/navigation';
import CommunityRow from '$features/communities/CommunityRow.svelte';
import type { Community } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { closestText } from '$lib/format/distance.ts';
import { currentPosition } from '$lib/platform';
import Seo from '$lib/seo/Seo.svelte';
import { Button, EmptyState, Icon, List, toasts } from '$ui';

const { data } = $props();
let locating = $state(false);

const followed = $derived(data.communities.filter((c) => me.follows.has(c.id)));
const others = $derived(data.communities.filter((c) => !me.follows.has(c.id)));

async function nearMe() {
	locating = true;
	try {
		const best = nearestCommunity(data.communities, await currentPosition());
		if (!best) return;
		if (!best.inside) toasts.push('info', closestText(best.community.name, best.distanceKm));
		goto(`/c/${best.community.slug}`);
	} catch (err) {
		toasts.fail(err, 'Location unavailable');
	} finally {
		locating = false;
	}
}
</script>

<Seo path="/explore" />

<header class="mb-6 rounded-card bg-forest p-5 text-white">
	<h1 class="text-3xl font-semibold tracking-tight">Where to, today?</h1>
	<p class="mt-1 text-white/80">Cafés, libraries, parks and trails that people near you keep up to date.</p>
	{#if data.communities.length}
		<Button class="mt-4 bg-glow text-forest hover:bg-glow hover:brightness-95" loading={locating} onclick={nearMe}><Icon name="locate" />Find places near me</Button>
	{/if}
</header>

{#snippet list(items: Community[])}
	<List>{#each items as c (c.id)}<li><CommunityRow community={c} /></li>{/each}</List>
{/snippet}

{#if data.communities.length === 0}
	<EmptyState title="No communities yet" body="An admin needs to create the first community." />
{:else}
	{#if followed.length}
		<h2 class="mb-2 text-sm font-medium text-ink-muted">Following</h2>
		{@render list(followed)}
		<h2 class="mb-2 mt-6 text-sm font-medium text-ink-muted">All communities</h2>
	{/if}
	{#if others.length}{@render list(others)}{/if}
{/if}

