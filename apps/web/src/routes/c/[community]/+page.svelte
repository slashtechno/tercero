<script lang="ts">
// About one city: what it is, its places on a map and in a list, and what changed lately. Its map is a picture that
// opens the real one, which shows all cities (/map).
import { hasRole } from '@tercero/authz';
import ActivityFeed from '$features/communities/ActivityFeed.svelte';
import FollowButton from '$features/communities/FollowButton.svelte';
import { areaOf } from '$features/map/area.ts';
import { placeHref } from '$features/places/href.ts';
import PlaceCard from '$features/places/PlaceCard.svelte';
import StillMap from '$features/places/StillMap.svelte';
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

<PageHeader title={c.name} subtitle={[plural(c.stats.places, 'place'), c.stats.followers && plural(c.stats.followers, 'follower')].filter(Boolean).join(' · ')} back="/map" backLabel="Map">
	{#snippet actions()}
		{#if hasRole(me.principal, 'MODERATOR')}<Button size="sm" variant="secondary" href="/staff?communityId={c.id}">Review queue</Button>{/if}
		<FollowButton communityId={c.id} />
	{/snippet}
</PageHeader>
{#if c.description}<p class="mb-4 max-w-prose leading-relaxed">{c.description}</p>{/if}

<!-- Phone: the map, then the list. From `lg` up the map stays beside the list. -->
<div class="grid gap-6 lg:grid-cols-[26rem_1fr] lg:items-start">
	<a href="/map?city={c.slug}" class="group relative block lg:sticky lg:top-[calc(var(--topbar-h)+1rem)] lg:order-last">
		<StillMap pins={data.pins} area={areaOf(c, data.pins)} label="Map of the places in {c.name}" class="h-56 lg:h-[calc(100dvh-7rem)]" />
		<span class="absolute left-3 top-3 inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium shadow-md group-hover:bg-surface-muted"><Icon name="map" />Open on the map</span>
	</a>

	<div class="min-w-0 space-y-8">
		<section>
			<div class="mb-2 flex items-center justify-between gap-2">
				<h2 class="text-lg font-semibold">Places</h2>
				<Button size="sm" variant="secondary" href="/add?city={c.slug}"><Icon name="plus" />Add a place</Button>
			</div>
			<PagedList {list} divided empty={{ title: 'No places yet', body: 'Know one? A moderator checks it before it appears.' }} errorTitle="Couldn't load the places">
				{#snippet row(p)}<PlaceCard place={p} href={placeHref(p)} />{/snippet}
			</PagedList>
		</section>

		<section>
			<h2 class="mb-3 text-lg font-semibold">Recent changes</h2>
			<ActivityFeed slug={c.slug} initial={data.activity} />
			<p class="mt-3 text-xs text-ink-muted">Members add the places and details, so some may be out of date.</p>
		</section>
	</div>
</div>
