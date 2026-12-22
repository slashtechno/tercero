<script lang="ts">
import { hasRole } from '@tercero/authz';
import ActivityFeed from '$features/communities/ActivityFeed.svelte';
import FollowButton from '$features/communities/FollowButton.svelte';
import { me } from '$lib/auth/me.svelte.ts';
import { plural } from '$lib/format/text.ts';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { Button, Card, Icon, PageHeader } from '$ui';

const { data } = $props();
const c = $derived(data.community);
</script>

<Seo title={pageTitle(`About ${c.name}`)} description={c.description || `Recent activity in ${c.name}.`} path="/c/{c.slug}/about" />

<PageHeader title={c.name} subtitle="{plural(c.stats.places, 'place')} · {plural(c.stats.followers, 'follower')}" back="/c/{c.slug}" backLabel="Map" />
<Card class="mb-6">
	{#if c.description}<p class="mb-3 text-[15px] leading-relaxed">{c.description}</p>{/if}
	<p class="text-xs text-ink-muted">Places and details come from community members and may be out of date.</p>
	<div class="mt-4 flex flex-wrap gap-2">
		<FollowButton communityId={c.id} />
		{#if hasRole(me.principal, 'MODERATOR')}<Button size="sm" variant="secondary" href="/staff?communityId={c.id}">Review queue</Button>{/if}
	</div>
</Card>

<section>
	<h2 class="mb-3 flex items-center gap-2 font-medium"><Icon name="activity" />Recent changes</h2>
	<ActivityFeed slug={c.slug} initial={data.activity} />
</section>
