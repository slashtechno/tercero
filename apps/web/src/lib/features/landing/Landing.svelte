<script lang="ts">
import { brand } from '@tercero/shared';
import CommunityRow from '$features/communities/CommunityRow.svelte';
import PlaceCard from '$features/places/PlaceCard.svelte';
import type { Community, PlaceSummary } from '$lib/api/types.ts';
import { session } from '$lib/auth';
import { timeAgo } from '$lib/format/time.ts';
import Seo from '$lib/seo/Seo.svelte';
import { Button, Icon } from '$ui';

const {
	communities,
	featured,
}: {
	communities: Community[];
	featured: { community: Community; places: PlaceSummary[] } | null;
} = $props();

/** The landing page shows the biggest communities. The full list, with a search, is on /explore. */
const SHOWN = 6;

/** False while the sign-in provider is still loading. */
const ready = $derived(session.status !== 'loading');
/** The newest confirmation among the featured places, shown under the card as proof that people keep them current. */
const lastConfirmed = $derived(
	featured?.places
		.map((p) => p.verifiedAt)
		.filter((v): v is string => !!v)
		.sort()
		.at(-1),
);
</script>

<Seo path="/" />

<div class="min-h-dvh bg-canvas">
	<section class="bg-forest text-white">
		<div class="mx-auto max-w-5xl px-5 pb-12 pt-5 sm:pb-24">
			<header class="flex items-center justify-between">
				<a href="/welcome" class="flex items-center gap-2 text-lg font-semibold">
					<img src="/favicon.svg" alt="" class="size-8" />{brand.name}
				</a>
				<!-- Hidden (but still taking space) until we know who is here, so nothing flips or jumps. -->
				<div class={ready ? '' : 'invisible'}>
					{#if session.signedIn}
						<Button href="/explore" variant="secondary" size="sm">Open the app</Button>
					{:else}
						<a href="/sign-in" class="rounded-full px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/10">Sign in</a>
					{/if}
				</div>
			</header>

			<div class="mt-8 grid items-center gap-6 sm:mt-20 sm:gap-10 sm:grid-cols-[1.2fr_1fr]">
				<div>
					<h1 class="text-3xl font-semibold leading-[1.1] tracking-tight sm:text-6xl sm:leading-[1.05]">
						Places to spend time, kept up by your neighbours.
					</h1>
					<p class="mt-4 max-w-prose text-base text-white/80 sm:mt-5 sm:text-lg">
						Cafés, libraries and parks where you can stay a while. Neighbours add the places and confirm the hours, <span class="whitespace-nowrap">Wi-Fi</span> and outlets.
					</p>
					<a href="/explore" class="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-glow px-6 py-3 font-semibold text-forest hover:brightness-95 sm:mt-8">
						<Icon name="map" class="size-5" />Find a place
					</a>
				</div>
				{#if featured}
					<div class="rounded-card bg-surface p-3 text-ink shadow-2xl shadow-black/30">
						<p class="px-2 pb-2 pt-1 text-sm font-medium text-ink-muted">Places in {featured.community.name}</p>
						<ul class="divide-y divide-line">
							{#each featured.places as p (p.id)}
								<li><PlaceCard place={p} href="/c/{featured.community.slug}/p/{p.slug}" /></li>
							{/each}
						</ul>
						{#if lastConfirmed}<p class="px-2 pb-1 pt-2 text-sm text-ink-muted">Last confirmed {timeAgo(lastConfirmed)}.</p>{/if}
					</div>
				{:else}
					<svg viewBox="0 0 320 320" class="mx-auto w-48 sm:w-full" aria-hidden="true">
						<circle cx="160" cy="180" r="130" fill="#f2c14e" opacity="0.16" />
						<circle cx="160" cy="180" r="84" fill="#f2c14e" opacity="0.18" />
						<g transform="translate(40 40) scale(0.234)">
							<path d="M332 792V472a180 180 0 0 1 360 0v320" fill="none" stroke="#fff" stroke-width="84" stroke-linecap="round" stroke-linejoin="round" />
							<circle cx="512" cy="560" r="62" fill="#f2c14e" />
							<path d="M252 792h520" stroke="#fff" stroke-width="84" stroke-linecap="round" />
						</g>
					</svg>
				{/if}
			</div>
		</div>
	</section>

	{#if communities.length}
		<section class="mx-auto max-w-5xl px-5 py-14">
			<h2 class="text-2xl font-semibold tracking-tight">Communities</h2>
			<ul class="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
				{#each communities.slice(0, SHOWN) as c (c.id)}
					<li class="min-w-0"><CommunityRow community={c} variant="card" /></li>
				{/each}
			</ul>
			{#if communities.length > SHOWN}<Button href="/explore" variant="secondary" class="mt-6">See all {communities.length} communities</Button>{/if}
		</section>
	{/if}

	<section class="bg-surface-muted">
		<div class="mx-auto max-w-5xl px-5 py-12 sm:flex sm:items-center sm:justify-between sm:gap-8">
			<div>
				<h2 class="text-2xl font-semibold tracking-tight">Know a place that belongs here?</h2>
				<p class="mt-1 text-ink-muted">Add it in a minute. A moderator checks it before it goes on the map.</p>
			</div>
			<Button href={session.signedIn ? '/explore' : '/sign-up'} class="mt-5 shrink-0 sm:mt-0 {ready ? '' : 'invisible'}">{session.signedIn ? 'Open the map' : 'Join and add a place'}</Button>
		</div>
	</section>

</div>
