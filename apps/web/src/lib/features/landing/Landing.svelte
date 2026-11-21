<script lang="ts">
import { brand } from '@tercero/shared';
import CommunityRow from '$features/communities/CommunityRow.svelte';
import PlaceCard from '$features/places/PlaceCard.svelte';
import type { Community, PlaceSummary } from '$lib/api/types.ts';
import { session } from '$lib/auth';
import Seo from '$lib/seo/Seo.svelte';
import { Button, Icon } from '$ui';

const {
	communities,
	featured,
}: {
	communities: Community[];
	featured: { community: Community; places: PlaceSummary[] } | null;
} = $props();

/** False while the sign-in provider is still loading. */
const ready = $derived(session.status !== 'loading');
</script>

<Seo path="/" />

<div class="min-h-dvh bg-canvas">
	<section class="bg-forest text-white">
		<div class="mx-auto max-w-5xl px-5 pb-16 pt-5 sm:pb-24">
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

			<div class="mt-14 grid items-center gap-10 sm:mt-20 sm:grid-cols-[1.2fr_1fr]">
				<div>
					<h1 class="text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
						Places to spend time, kept up by your neighbours.
					</h1>
					<p class="mt-5 max-w-prose text-lg text-white/80">
						Cafés, libraries and parks where you can stay a while. Neighbours add the places and confirm the hours, <span class="whitespace-nowrap">Wi-Fi</span> and outlets.
					</p>
					<div class="mt-8 flex flex-wrap gap-3">
						<a href="/explore" class="inline-flex min-h-12 items-center gap-2 rounded-full bg-glow px-6 py-3 font-semibold text-forest hover:brightness-95">
							<Icon name="map" class="size-5" />Find a place
						</a>
						{#if !session.signedIn}
							<a href="/sign-up" class="inline-flex min-h-12 items-center rounded-full border border-white/40 px-6 py-3 font-medium hover:bg-white/10 {ready ? '' : 'invisible'}">Create an account</a>
						{/if}
					</div>
				</div>
				{#if featured}
					<div class="rounded-card bg-surface p-3 text-ink shadow-2xl shadow-black/30">
						<p class="px-2 pb-2 pt-1 text-sm font-medium text-ink-muted">Places in {featured.community.name}</p>
						<ul class="divide-y divide-line">
							{#each featured.places as p (p.id)}
								<li><PlaceCard place={p} href="/c/{featured.community.slug}/p/{p.slug}" /></li>
							{/each}
						</ul>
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
				{#each communities as c (c.id)}
					<li class="min-w-0"><CommunityRow community={c} variant="card" /></li>
				{/each}
			</ul>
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
