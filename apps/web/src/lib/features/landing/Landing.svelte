<script lang="ts">
// The first page for a new visitor. Its one job is choosing a city, so the cities are the buttons.
import { brand } from '@tercero/shared';
import NearMeButton from '$features/communities/NearMeButton.svelte';
import PlaceCard from '$features/places/PlaceCard.svelte';
import BrandLink from '$features/shell/BrandLink.svelte';
import type { Community, PlaceSummary } from '$lib/api/types.ts';
import { session } from '$lib/auth';
import { plural } from '$lib/format/text.ts';
import Seo from '$lib/seo/Seo.svelte';
import { Button, Icon, List, TextLink, Time } from '$ui';

const {
	communities,
	featured,
}: {
	communities: Community[];
	featured: { community: Community; places: PlaceSummary[] } | null;
} = $props();

/** The biggest cities. The full list, with a search, is on /explore. */
const SHOWN = 5;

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

			{#if communities.length}
				<h2 class="mb-3 mt-8 font-medium">Choose your city</h2>
				<ul class="flex flex-wrap gap-2">
					{#each communities.slice(0, SHOWN) as c, i (c.id)}
						<li><Button href="/c/{c.slug}" variant={i === 0 ? 'primary' : 'secondary'}>{c.name}{#if c._count.places}<span class="font-normal opacity-75">{plural(c._count.places, 'place')}</span>{/if}</Button></li>
					{/each}
					{#if communities.length > SHOWN}<li><Button href="/explore" variant="secondary">All {communities.length} cities<Icon name="chevron-right" /></Button></li>{/if}
					{#if communities.length > 1}<li><NearMeButton {communities} /></li>{/if}
				</ul>
			{/if}
		</div>

		{#if featured}
			<section>
				<div class="mb-2 flex items-baseline justify-between gap-3">
					<h2 class="font-medium">In {featured.community.name}</h2>
					<TextLink class="text-sm" href="/c/{featured.community.slug}">See all on the map</TextLink>
				</div>
				<List>
					{#each featured.places as p (p.id)}<li><PlaceCard place={p} href="/c/{featured.community.slug}/p/{p.slug}" /></li>{/each}
				</List>
				{#if lastConfirmed}<p class="mt-2 text-sm text-ink-muted">Last confirmed <Time at={lastConfirmed} />.</p>{/if}
			</section>
		{/if}
	</main>

	<footer class="border-t border-line py-5 text-sm text-ink-muted">
		{#if featured}Know a place that's missing? <TextLink href="/c/{featured.community.slug}/suggest">Add it to {brand.name}</TextLink>. It's free, and a moderator checks each one.{:else}{brand.name} is free to use.{/if}
	</footer>
</div>
