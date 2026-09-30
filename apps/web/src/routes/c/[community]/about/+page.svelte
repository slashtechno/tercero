<script lang="ts">
import ActivityFeed from '$features/communities/ActivityFeed.svelte';
import FollowButton from '$features/communities/FollowButton.svelte';
import Leaderboard from '$features/communities/Leaderboard.svelte';
import { plural } from '$lib/format/text.ts';
import { Icon, PageHeader } from '$ui';

const { data } = $props();
const c = $derived(data.community);
</script>

<svelte:head>
	<title>About {c.name} · Tercero</title>
	<meta name="description" content={c.description || `Top contributors and recent activity in ${c.name}.`} />
</svelte:head>

<PageHeader title={c.name} subtitle={`${plural(c.stats.places, 'place')} · ${plural(c.stats.followers, 'follower')}`} back="/c/{c.slug}">
	{#snippet actions()}<FollowButton communityId={c.id} />{/snippet}
</PageHeader>

{#if c.description}<p class="mb-6 text-[15px] leading-relaxed">{c.description}</p>{/if}

<section class="mb-8">
	<h2 class="mb-3 flex items-center gap-2 font-medium"><Icon name="trophy" />Top contributors</h2>
	<Leaderboard board={data.leaderboard} />
</section>

<section>
	<h2 class="mb-3 flex items-center gap-2 font-medium"><Icon name="activity" />Recent activity</h2>
	<ActivityFeed slug={c.slug} initial={data.activity} />
</section>
