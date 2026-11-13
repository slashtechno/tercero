<script lang="ts">
import { brand } from '@tercero/shared';
import ActivityFeed from '$features/communities/ActivityFeed.svelte';
import FollowButton from '$features/communities/FollowButton.svelte';
import { plural } from '$lib/format/text.ts';
import { Icon } from '$ui';

const { data } = $props();
const c = $derived(data.community);
</script>

<svelte:head>
	<title>About {c.name} · {brand.name}</title>
	<meta name="description" content={c.description || `Recent activity in ${c.name}.`} />
</svelte:head>

<a href="/c/{c.slug}" class="-ml-2 inline-flex min-h-11 items-center px-2 text-sm text-ink-muted">← {c.name}</a>
<header class="mb-6 rounded-card border border-line bg-surface p-4">
	<h1 class="text-2xl font-semibold tracking-tight">{c.name}</h1>
	<p class="mt-1 text-sm text-ink-muted">{plural(c.stats.places, 'place')} · {plural(c.stats.followers, 'follower')}</p>
	{#if c.description}<p class="mt-3 text-[15px] leading-relaxed">{c.description}</p>{/if}
	<p class="mt-3 text-xs text-ink-muted">Places and details come from community members and may be out of date.</p>
	<div class="mt-4"><FollowButton communityId={c.id} /></div>
</header>

<section>
	<h2 class="mb-3 flex items-center gap-2 font-medium"><Icon name="activity" />Recent changes</h2>
	<ActivityFeed slug={c.slug} initial={data.activity} />
</section>
