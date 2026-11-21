<script lang="ts">
import { hasRole } from '@tercero/authz';
import { untrack } from 'svelte';
import { SvelteSet } from 'svelte/reactivity';
import { page } from '$app/state';
import PlaceCard from '$features/places/PlaceCard.svelte';
import { staffApi } from '$features/staff/api.ts';
import SuggestionQueue from '$features/suggestions/SuggestionQueue.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { debouncedReload, Paged } from '$lib/api/paged.svelte.ts';
import type { Community, PendingImage, PlaceSummary, QueueItem } from '$lib/api/types.ts';
import { RequireRole } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { setUrlParam } from '$lib/url/params.svelte.ts';
import {
	Button,
	Card,
	EmptyState,
	Icon,
	Input,
	Loading,
	LoadMore,
	PagedList,
	PageHeader,
	Select,
	Tabs,
	toasts,
} from '$ui';

// Filter and tab live in the URL so returning from a review keeps them (`/staff?communityId=…&tab=…`).
const communityId = $derived(page.url.searchParams.get('communityId') ?? '');
// What the API gets: no community means all of them. An empty string would be an invalid id.
const scope = $derived(communityId || undefined);
const tab = $derived(page.url.searchParams.get('tab') ?? 'suggestions');

let communities = $state<Community[]>([]);
const suggestions = new Paged<QueueItem>((cursor) => staffApi.queue('PENDING', scope, cursor));
const images = new Paged<PendingImage>((cursor) => staffApi.pendingImages(scope, cursor));
const places = new Paged<PlaceSummary>((cursor) => staffApi.places(scope, placeQuery, cursor));
let placeQuery = $state('');
// Photos being decided right now. Several can be in flight at once.
const moderating = new SvelteSet<string>();

const community = $derived(communities.find((c) => c.id === communityId));

let communitiesFailed = $state(false);
function loadCommunities() {
	communitiesFailed = false;
	unwrap(api.public.communities.$get())
		.then((c) => (communities = c))
		.catch(() => (communitiesFailed = true));
}
$effect(loadCommunities);
const reload = () => {
	suggestions.reload();
	images.reload();
};
$effect(() => {
	void communityId;
	if (!hasRole(me.principal, 'MODERATOR')) {
		untrack(() => {
			suggestions.reset();
			images.reset();
		});
		return;
	}
	// Clear the lists first: old rows must not stay on screen (and selectable) under a new filter.
	untrack(() => {
		suggestions.reset();
		images.reset();
		reload();
	});
});
// Search as you type; Paged drops responses for an older query or community.
$effect(() => {
	void communityId;
	if (tab === 'places') return debouncedReload(places, () => placeQuery);
});

async function moderate(id: string, status: 'APPROVED' | 'REJECTED') {
	moderating.add(id);
	try {
		await staffApi.moderateImage(id, status);
		toasts.push('success', status === 'APPROVED' ? 'Photo approved' : 'Photo rejected');
		images.items = images.items.filter((i) => i.id !== id);
	} finally {
		moderating.delete(id);
	}
}
// No count until both lists have loaded: "Nothing is waiting" before that would be a guess.
const queueLine = $derived.by(() => {
	if (suggestions.loading || images.loading) return undefined;
	if (!suggestions.items.length && !images.items.length) return 'Nothing is waiting';
	const more = (list: { hasMore: boolean }) => (list.hasMore ? '+' : '');
	return `${suggestions.items.length}${more(suggestions)} suggestions · ${images.items.length}${more(images)} photos waiting`;
});
async function exportCsv() {
	if (community) await staffApi.exportCsv(community.id, `${community.slug}-places.csv`);
}
</script>

<PageHeader title="Review queue" subtitle={queueLine}>
	{#snippet actions()}
		{#if hasRole(me.principal, 'ADMIN')}<Button size="sm" variant="secondary" href="/admin">Admin</Button>{/if}
	{/snippet}
</PageHeader>

<RequireRole role="MODERATOR" action="moderate" denied={{ title: 'Moderators only', body: 'An admin can make you a moderator.' }}>
	{#if communitiesFailed}
		<EmptyState title="Couldn't load communities" body="The community picker needs them.">
			<Button onclick={loadCommunities}>Retry</Button>
		</EmptyState>
	{/if}
	<div class="mb-3">
		<Select bind:value={() => communityId, (v) => setUrlParam('communityId', v)} options={communities.map((c) => ({ value: c.id, label: c.name }))} placeholder="All communities" aria-label="Community" />
	</div>
	<Tabs
		tabs={[
			{ key: 'suggestions', label: 'Suggestions', count: suggestions.hasMore ? undefined : suggestions.items.length },
			{ key: 'images', label: 'Photos', count: images.hasMore ? undefined : images.items.length },
			{ key: 'places', label: 'Places' },
		]}
		bind:active={() => tab, (t) => setUrlParam('tab', t === 'suggestions' ? '' : t)}
	>

	{#if tab === 'suggestions'}
		{#if suggestions.loading && suggestions.items.length === 0}<Loading />
		{:else if suggestions.error && suggestions.items.length === 0}
			<EmptyState title="Couldn't load suggestions" body={suggestions.error.message}>
				<Button onclick={() => suggestions.reload()}>Retry</Button>
			</EmptyState>
		{:else}
			<SuggestionQueue items={suggestions.items} onchanged={reload} />
			<LoadMore hasMore={suggestions.hasMore} busy={suggestions.busy} onclick={() => suggestions.more()} />
		{/if}
	{:else if tab === 'images'}
		<PagedList list={images} class="grid gap-4" empty={{ title: 'No photos to review' }} errorTitle="Couldn't load photos">
			{#snippet row(img)}
				<Card padding="p-0" class="overflow-hidden">
					<img src={img.url} alt={img.alt} class="max-h-96 w-full bg-surface-muted object-contain" />
					<div class="flex items-center justify-between gap-2 p-3">
						<p class="truncate text-sm">{img.place.name} <span class="text-ink-muted">· {img.place.community.name}</span></p>
						<div class="flex gap-2">
							<Button size="sm" variant="danger" disabled={moderating.has(img.id)} onclick={() => moderate(img.id, 'REJECTED')}>Reject</Button>
							<Button size="sm" loading={moderating.has(img.id)} onclick={() => moderate(img.id, 'APPROVED')}>Approve</Button>
						</div>
					</div>
				</Card>
			{/snippet}
		</PagedList>
	{:else}
		<div class="space-y-3">
			<div class="flex gap-2">
				<Input type="search" placeholder="Find a place to edit" aria-label="Find a place" bind:value={placeQuery} />
				{#if community}<Button variant="secondary" onclick={exportCsv}><Icon name="download" />CSV</Button>{/if}
			</div>
			<PagedList list={places} empty={{ title: 'No matching places' }} errorTitle="Couldn't load places">
				{#snippet row(p)}<PlaceCard place={p} href="/staff/places/{p.id}" showCommunity={!communityId} />{/snippet}
			</PagedList>
		</div>
	{/if}
	</Tabs>
</RequireRole>
