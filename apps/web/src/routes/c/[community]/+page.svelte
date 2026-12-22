<script lang="ts">
// About one city: what it is, its places, and what changed lately. The map itself is one for all cities (/map).
import { hasRole } from '@tercero/authz';
import ActivityFeed from '$features/communities/ActivityFeed.svelte';
import FollowButton from '$features/communities/FollowButton.svelte';
import { placeHref } from '$features/places/href.ts';
import PlaceCard from '$features/places/PlaceCard.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { PlaceSummary } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { plural } from '$lib/format/text.ts';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { Button, Icon, PagedList, PageHeader } from '$ui';

const { data } = $props();
const c = $derived(data.community);
const list = new Paged<PlaceSummary>((cursor) =>
	unwrap(api.public.places.$get({ query: { communityId: c.id, cursor } })),
);
// The first page comes with the page, so it is in the HTML that the server sends.
// svelte-ignore state_referenced_locally
list.set(data.places);
</script>

<Seo title={pageTitle(c.name)} description={c.description || `Cafés, libraries and parks in ${c.name}, with hours, Wi-Fi and outlets.`} path="/c/{c.slug}" />

<PageHeader title={c.name} subtitle="{plural(c.stats.places, 'place')} · {plural(c.stats.followers, 'follower')}" back="/map" backLabel="Map" />
{#if c.description}<p class="mb-4 text-[15px] leading-relaxed">{c.description}</p>{/if}
<div class="flex flex-wrap gap-2">
	<Button size="sm" href="/map?city={c.slug}"><Icon name="map" />Open on the map</Button>
	<FollowButton communityId={c.id} />
	{#if hasRole(me.principal, 'MODERATOR')}<Button size="sm" variant="secondary" href="/staff?communityId={c.id}">Review queue</Button>{/if}
</div>

<section class="mt-6">
	<div class="mb-2 flex items-center justify-between gap-2">
		<h2 class="font-medium">Places</h2>
		<Button size="sm" variant="ghost" href="/add?city={c.slug}"><Icon name="plus" />Add a place</Button>
	</div>
	<PagedList {list} divided empty={{ title: 'No places yet', body: 'Know one? A moderator checks it before it appears.' }} errorTitle="Couldn't load the places">
		{#snippet row(p)}<PlaceCard place={p} href={placeHref(p)} />{/snippet}
	</PagedList>
</section>

<section class="mt-8">
	<h2 class="mb-3 font-medium">Recent changes</h2>
	<ActivityFeed slug={c.slug} initial={data.activity} />
	<p class="mt-3 text-xs text-ink-muted">Members add the places and details, so some may be out of date.</p>
</section>
