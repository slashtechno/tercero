<script lang="ts">
import { isFact } from '@tercero/shared';
import { navigating, page } from '$app/state';
import PlaceCard from '$features/places/PlaceCard.svelte';
import PlaceFilters from '$features/places/PlaceFilters.svelte';
import PlaceMap from '$features/places/PlaceMap.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { PlaceSummary } from '$lib/api/types.ts';
import { plural } from '$lib/format/text.ts';
import type { Viewport } from '$lib/map';
import { currentPosition } from '$lib/platform';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { urlState } from '$lib/url/params.svelte.ts';
import { Button, EmptyState, Icon, IconButton, List, LoadMore, PageHeader, toasts } from '$ui';

const { data } = $props();

// Filter state mirrors the URL (see urlState). The load function refetches on every URL change.
const f = urlState(
	(s) => ({
		q: s.get('q') ?? '',
		category: data.categories.some((c) => c.slug === s.get('category'))
			? (s.get('category') ?? '')
			: '',
		has: s.getAll('has').filter(isFact),
		openNow: s.get('openNow') === 'true',
		near: s.get('near') ?? '',
		view: s.get('view') === 'list' ? 'list' : 'map',
	}),
	(f) => {
		const params = new URLSearchParams();
		if (f.q) params.set('q', f.q);
		if (f.category) params.set('category', f.category);
		for (const key of f.has) params.append('has', key);
		if (f.openNow) params.set('openNow', 'true');
		if (f.near) params.set('near', f.near);
		if (f.view === 'list') params.set('view', 'list');
		return params;
	},
);
const refreshing = $derived(navigating.to?.url.pathname === page.url.pathname);

// The load function fetches the first page for the current URL; "Show more" appends with the same query.
// svelte-ignore state_referenced_locally
const list = new Paged<PlaceSummary>(
	(cursor) =>
		unwrap(
			api.public.communities[':communitySlug'].places.$get({
				param: { communitySlug: data.community.slug },
				query: { ...data.query, cursor },
			}),
		),
	{ items: data.places, nextCursor: data.nextCursor },
);
$effect(() => list.set({ items: data.places, nextCursor: data.nextCursor }));

let locating = $state(false);
async function toggleNearest() {
	if (f.near) {
		f.near = '';
		return;
	}
	locating = true;
	try {
		const p = await currentPosition();
		f.near = `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`;
	} catch (err) {
		toasts.fail(err, 'Location unavailable');
	} finally {
		locating = false;
	}
}

// Selected category first-class even when this community has no place in it (a link or an old bookmark).
const categories = $derived(
	f.category && !data.communityCategories.some((c) => c.slug === f.category)
		? [...data.communityCategories, ...data.categories.filter((c) => c.slug === f.category)]
		: data.communityCategories,
);
// Back from a place page, the map keeps its view and the open preview (SvelteKit stores this with the history entry).
let controls = $state<HTMLElement>();
let viewport = $state.raw<Viewport | null>(null);
let selectedId = $state<string | null>(null);
export const snapshot = {
	capture: () => ({ viewport, selectedId }),
	restore: (saved: { viewport: Viewport | null; selectedId: string | null }) => {
		viewport = saved.viewport;
		selectedId = saved.selectedId;
	},
};
const mapView = $derived(f.view === 'map');
const filtered = $derived(!!(f.q || f.category || f.has.length || f.openNow || f.near));
const href = (p: { slug: string }) => `/c/${data.community.slug}/p/${p.slug}`;
</script>

<Seo title={pageTitle(data.community.name)} description={data.community.description || `Cafés, libraries and parks in ${data.community.name}, with hours and amenities.`} path="/c/{data.community.slug}" />

<!-- Phone: the map fills the screen under floating controls, or the list replaces it. From `lg` up both sit side by side and the switch is hidden. -->
<div class="lg:grid lg:h-[calc(100dvh-7rem)] lg:grid-cols-[28rem_1fr] lg:gap-6">
	<section class="flex min-h-0 flex-col lg:overflow-y-auto lg:pr-1">
		<div class={mapView ? 'hidden lg:block' : ''}>
			<PageHeader title={data.community.name} back={data.hasOtherCommunities ? '/explore' : undefined} backLabel="All communities">
				{#snippet actions()}
					<Button size="sm" variant="secondary" href="/c/{data.community.slug}/suggest"><Icon name="plus" />Add a place</Button>
				{/snippet}
			</PageHeader>
		</div>

		<div bind:this={controls} class={mapView ? 'fixed inset-x-0 top-safe z-20 px-4 lg:static lg:z-auto lg:px-0' : ''}>
			<PlaceFilters
				categories={categories}
				bind:q={f.q}
				bind:category={f.category}
				bind:has={f.has}
				bind:openNow={f.openNow}
				nearest={!!f.near}
				{locating}
				onnearest={toggleNearest}
			>
				{#snippet trailing()}
					<IconButton class="lg:hidden" icon={mapView ? 'list' : 'map'} label={mapView ? 'Show list' : 'Show map'} onclick={() => (f.view = mapView ? 'list' : 'map')} />
				{/snippet}
			</PlaceFilters>
		</div>

		<div class={mapView ? 'hidden lg:block' : ''}>
			<p class="mt-4 text-sm text-ink-muted" aria-live="polite">
				{list.hasMore ? `${list.items.length}+ places` : plural(list.items.length, 'place')}
			</p>

			<div class="mt-3 transition-opacity {refreshing ? 'opacity-60' : ''}" aria-busy={refreshing}>
				{#if list.items.length === 0}
					<EmptyState title={filtered ? 'No places match' : 'No places yet'} body={filtered ? 'Remove a filter, or add the place you have in mind.' : 'Be the first to add one. A moderator checks it before it appears.'}>
						<Button href="/c/{data.community.slug}/suggest">Add a place</Button>
					</EmptyState>
				{:else}
					<List>{#each list.items as p (p.id)}<li><PlaceCard place={p} href={href(p)} /></li>{/each}</List>
				{/if}
				<LoadMore hasMore={list.hasMore} busy={list.busy} onclick={() => list.more()} />
				<p class="mt-6 text-center text-sm">
					<a class="inline-flex min-h-11 items-center text-ink-muted underline" href="/c/{data.community.slug}/about">About {data.community.name}</a>
				</p>
			</div>
		</div>
	</section>

	<div class="{mapView ? 'fixed inset-x-0 top-bars bottom-nav z-0' : 'hidden'} lg:static lg:block lg:h-auto">
		<PlaceMap pins={data.pins} truncated={data.pinsTruncated} communitySlug={data.community.slug} center={{ lat: data.community.lat, lng: data.community.lng }} hrefFor={href} addHref="/c/{data.community.slug}/suggest" overlay={controls} bind:viewport bind:selectedId />
	</div>
</div>
