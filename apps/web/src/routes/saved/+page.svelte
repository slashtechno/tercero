<script lang="ts">
// The places someone saved, in every city.
import { untrack } from 'svelte';
import { placeHref } from '$features/places/href.ts';
import PlaceCard from '$features/places/PlaceCard.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { Favorite } from '$lib/api/types.ts';
import { SignInGate, session } from '$lib/auth';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { Button, Loading, PagedList, PageHeader } from '$ui';

const favorites = new Paged<Favorite>((cursor) =>
	unwrap(api.me.favorites.$get({ query: { cursor } })),
);
// Signing out, or switching accounts, must not leave the previous person's list on screen.
$effect(() => {
	const signedIn = session.signedIn;
	untrack(() => {
		favorites.reset();
		if (signedIn) favorites.reload();
	});
});
</script>

<Seo title={pageTitle('Saved')} noindex />
<PageHeader title="Saved" />

{#if session.status === 'loading'}
	<Loading />
{:else if !session.signedIn}
	<SignInGate reason="save" />
{:else}
	<PagedList list={favorites} divided key={(f) => f.place.id} errorTitle="Couldn't load your saved places" empty={{ title: 'Nothing saved yet', body: 'Tap Save on a place to keep it here.' }}>
		{#snippet row(f)}<PlaceCard place={f.place} href={placeHref(f.place)} showCommunity />{/snippet}
		{#snippet emptyAction()}<Button href="/c" variant="secondary">Find places</Button>{/snippet}
	</PagedList>
{/if}
