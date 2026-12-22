<script lang="ts">
// The first page for a new visitor: what the app is for, one search to start with, and real places.
import { brand } from '@tercero/shared';
import { goto } from '$app/navigation';
import { lastView } from '$features/map/last-view.ts';
import { placeHref } from '$features/places/href.ts';
import PlaceCard from '$features/places/PlaceCard.svelte';
import BrandLink from '$features/shell/BrandLink.svelte';
import type { Community, PlaceSummary } from '$lib/api/types.ts';
import { session } from '$lib/auth';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { currentPosition } from '$lib/platform';
import Seo from '$lib/seo/Seo.svelte';
import { Button, Icon, Input, List, TextLink, Time, toasts } from '$ui';

const {
	communities,
	featured,
}: {
	communities: Community[];
	featured: { community: Community; places: PlaceSummary[] } | null;
} = $props();

/** The biggest cities, as examples of where the app works. The search finds the rest. */
const SHOWN = 5;

let q = $state('');
const typed = $derived(q.trim().toLowerCase());
/** The name of a city opens that city. Anything else is a search for a place. Without JavaScript the form does the latter. */
function search(e: SubmitEvent) {
	e.preventDefault();
	const city = communities.find((c) => c.name.toLowerCase() === typed);
	goto(city ? `/c/${city.slug}` : typed ? `/map?q=${encodeURIComponent(q.trim())}` : '/map');
}

const locating = new Busy();
/** The position stays on this device: the map opens there, and nothing is put in the address. */
const nearMe = () =>
	locating.run(async () => {
		try {
			lastView.set({ ...(await currentPosition()), zoom: 14 });
			await goto('/map');
		} catch (err) {
			toasts.fail(err, 'Location unavailable');
		}
	});

/** The newest confirmation among the featured places: proof that people keep them current. */
const lastConfirmed = $derived(
	featured?.places
		.map((p) => p.verifiedAt)
		.filter((v): v is string => !!v)
		.sort()
		.at(-1),
);
</script>

<Seo path="/" />

<div class="mx-auto flex min-h-dvh max-w-5xl flex-col px-5">
	<header class="flex h-16 items-center justify-between">
		<BrandLink />
		<!-- Hidden (but still taking space) until we know who is here, so nothing flips or jumps. -->
		<div class={session.status === 'loading' ? 'invisible' : ''}>
			{#if session.signedIn}<Button href="/me" variant="ghost" size="sm">You</Button>{:else}<Button href="/sign-in" variant="ghost" size="sm">Sign in</Button>{/if}
		</div>
	</header>

	<main class="grid flex-1 content-center items-start gap-10 py-8 md:grid-cols-[1.1fr_1fr] md:gap-16 md:py-16">
		<div>
			<h1 class="text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">Find a place to work, read or meet</h1>
			<p class="mt-4 max-w-prose text-ink-muted sm:text-lg">Cafés, libraries and parks where you can stay a while, with the hours, Wi-Fi and outlets. The people who go there keep it up to date.</p>

			<form action="/map" onsubmit={search} class="mt-8 flex max-w-md gap-2">
				<Input type="search" name="q" bind:value={q} placeholder="City or place" aria-label="City or place" class="flex-1" list="cities" />
				<Button type="submit">Search</Button>
				<datalist id="cities">{#each communities as c (c.id)}<option value={c.name}></option>{/each}</datalist>
			</form>
			<div class="mt-3">
				<Button variant="secondary" loading={locating.now} onclick={nearMe}><Icon name="locate" />Near me</Button>
			</div>
			{#if communities.length}
				<p class="mt-5 text-sm text-ink-muted">
					Now in {#each communities.slice(0, SHOWN) as c, i (c.id)}{i ? ', ' : ''}<TextLink href="/c/{c.slug}">{c.name}</TextLink>{/each}{#if communities.length > SHOWN}{' '}and {communities.length - SHOWN} more{/if}.
				</p>
			{/if}
		</div>

		{#if featured}
			<section>
				<div class="mb-2 flex items-baseline justify-between gap-3">
					<h2 class="font-medium">In {featured.community.name}</h2>
					<TextLink class="text-sm" href="/c/{featured.community.slug}">See all on the map</TextLink>
				</div>
				<List>
					{#each featured.places as p (p.id)}<li><PlaceCard place={p} href={placeHref(p)} /></li>{/each}
				</List>
				{#if lastConfirmed}<p class="mt-2 text-sm text-ink-muted">Last confirmed <Time at={lastConfirmed} />.</p>{/if}
			</section>
		{/if}
	</main>

	<footer class="border-t border-line py-5 text-sm text-ink-muted">
		{#if featured}Know a place that's missing? <TextLink href="/add">Add it to {brand.name}</TextLink>. It's free, and a moderator checks each one.{:else}{brand.name} is free to use.{/if}
	</footer>
</div>
