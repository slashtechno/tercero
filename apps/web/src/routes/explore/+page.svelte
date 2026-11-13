<script lang="ts">
import { brand, nearestCommunity } from '@tercero/shared';
import { onMount } from 'svelte';
import { goto } from '$app/navigation';
import { EXPLORE_START, lastCommunity } from '$features/communities/store.ts';
import type { Community } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { plural } from '$lib/format/text.ts';
import { currentPosition } from '$lib/platform';
import { categoryColor } from '$lib/ui/categoryColor.ts';
import { Button, EmptyState, Icon, Spinner, toasts } from '$ui';

const { data } = $props();
let locating = $state(false);

const followed = $derived(data.communities.filter((c) => me.follows.has(c.id)));
const others = $derived(data.communities.filter((c) => !me.follows.has(c.id)));

/** True while the first visit of a session picks a community. The list only shows when that finds nothing. */
let opening = $state(true);

/** Where to open: the last community, else (per EXPLORE_START) the nearest or the one with the most places. */
async function pickCommunity(): Promise<{ slug: string; note?: string } | null> {
	const list = data.communities;
	const remembered = lastCommunity.get();
	if (remembered && list.some((c) => c.slug === remembered)) return { slug: remembered };
	if (EXPLORE_START === 'nearest') {
		try {
			const here = await Promise.race([
				currentPosition(),
				new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000)),
			]);
			const best = nearestCommunity(list, here);
			if (best)
				return {
					slug: best.community.slug,
					note: best.inside
						? undefined
						: `Closest is ${best.community.name}, ${Math.round(best.distanceKm)} km away`,
				};
		} catch {
			// Location denied, unavailable or slow: use the biggest community instead.
		}
	}
	const biggest = [...list].sort((a, b) => b._count.places - a._count.places)[0];
	// An empty community is a dead end for a visitor. Show the list instead.
	return biggest && biggest._count.places > 0 ? { slug: biggest.slug } : null;
}

onMount(async () => {
	// Opening once per session keeps "Back" to this page from bouncing the user away again.
	if (!lastCommunity.claimAutoOpen()) {
		opening = false;
		return;
	}
	const dest = await pickCommunity();
	if (!dest) {
		opening = false;
		return;
	}
	if (dest.note) toasts.push('info', dest.note);
	goto(`/c/${dest.slug}`, { replaceState: true });
});

async function nearMe() {
	locating = true;
	try {
		const best = nearestCommunity(data.communities, await currentPosition());
		if (!best) return;
		if (!best.inside)
			toasts.push(
				'info',
				`Closest is ${best.community.name}, ${Math.round(best.distanceKm)} km away`,
			);
		goto(`/c/${best.community.slug}`);
	} catch (err) {
		toasts.push('error', err instanceof Error ? err.message : 'Location unavailable');
	} finally {
		locating = false;
	}
}
</script>

<svelte:head>
	<title>{brand.name} · {brand.tagline}</title>
	<meta name="description" content={brand.description} />
</svelte:head>

<header class="mb-6 rounded-card bg-forest p-5 text-white">
	<h1 class="text-3xl font-semibold tracking-tight">Where to, today?</h1>
	<p class="mt-1 text-white/80">Cafés, libraries, parks and trails that people near you keep up to date.</p>
	{#if data.communities.length}
		<Button class="mt-4 !bg-glow !text-forest hover:brightness-95" loading={locating} onclick={nearMe}><Icon name="locate" />Find places near me</Button>
	{/if}
</header>

{#snippet list(items: Community[])}
	<ul class="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
		{#each items as c (c.id)}
			<li>
				<a href="/c/{c.slug}" class="flex min-h-16 items-center gap-3 p-3 hover:bg-canvas">
					<span
						class="flex size-12 shrink-0 items-center justify-center rounded-lg text-lg font-semibold text-white"
						style="background:{categoryColor(c.slug)}"
						aria-hidden="true">{c.name.slice(0, 1).toUpperCase()}</span>
					<span class="min-w-0 flex-1">
						<span class="block truncate font-medium">{c.name}</span>
						<span class="block truncate text-sm text-ink-muted">{plural(c._count.places, 'place')}{c.description ? ` · ${c.description}` : ''}</span>
					</span>
					<Icon name="chevron-right" class="size-5 shrink-0 text-ink-muted" />
				</a>
			</li>
		{/each}
	</ul>
{/snippet}

{#if opening && data.communities.length}
	<div class="text-center text-ink-muted"><Spinner /><p>{EXPLORE_START === 'nearest' ? 'Finding places near you…' : 'Opening the map…'}</p></div>
{:else if data.communities.length === 0}
	<EmptyState title="No communities yet" body="An admin needs to create the first community." />
{:else}
	{#if followed.length}
		<h2 class="mb-2 text-sm font-medium text-ink-muted">Following</h2>
		{@render list(followed)}
		<h2 class="mb-2 mt-6 text-sm font-medium text-ink-muted">All communities</h2>
	{/if}
	{#if others.length}{@render list(others)}{/if}
{/if}

<p class="mt-8 text-center text-sm text-ink-muted"><a href="/welcome" class="hover:text-ink hover:underline">About {brand.name}</a></p>
