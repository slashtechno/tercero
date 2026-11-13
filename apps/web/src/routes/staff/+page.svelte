<script lang="ts">
import { hasRole } from '@tercero/authz';
import { untrack } from 'svelte';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import PlaceCard from '$features/places/PlaceCard.svelte';
import { staffApi } from '$features/staff/api.ts';
import SuggestionQueue from '$features/suggestions/SuggestionQueue.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { Community, PendingImage, PlaceSummary, QueueItem } from '$lib/api/types.ts';
import { SignInPrompt, session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import {
	Button,
	EmptyState,
	Icon,
	Input,
	LoadMore,
	PageHeader,
	Select,
	Spinner,
	Tabs,
	toasts,
} from '$ui';

// Filter and tab live in the URL so returning from a review keeps them (`/staff?communityId=…&tab=…`).
const communityId = $derived(page.url.searchParams.get('communityId') ?? '');
const tab = $derived(page.url.searchParams.get('tab') ?? 'suggestions');
function setParam(key: string, value: string) {
	const url = new URL(page.url);
	if (value) url.searchParams.set(key, value);
	else url.searchParams.delete(key);
	goto(url, { replaceState: true, keepFocus: true, noScroll: true });
}

let communities = $state<Community[]>([]);
const suggestions = new Paged<QueueItem>((cursor) =>
	staffApi.queue('PENDING', communityId || undefined, cursor),
);
const images = new Paged<PendingImage>((cursor) =>
	staffApi.pendingImages(communityId || undefined, cursor),
);
const places = new Paged<PlaceSummary>((cursor) =>
	staffApi.places(communityId, placeQuery, cursor),
);
let placeQuery = $state('');
let moderating = $state<string | null>(null);

const community = $derived(communities.find((c) => c.id === communityId));

$effect(() => {
	unwrap(api.public.communities.$get()).then((c) => (communities = c));
});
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
// Search as you type: debounced; Paged drops responses for an older query or community.
$effect(() => {
	if (tab !== 'places' || !communityId) return;
	void placeQuery;
	untrack(() => {
		places.reset();
		places.loading = true;
	});
	const t = setTimeout(() => places.reload(), 250);
	return () => clearTimeout(t);
});

async function moderate(id: string, status: 'APPROVED' | 'REJECTED') {
	moderating = id;
	try {
		await staffApi.moderateImage(id, status);
		toasts.push('success', status === 'APPROVED' ? 'Photo approved' : 'Photo rejected');
		images.items = images.items.filter((i) => i.id !== id);
	} finally {
		moderating = null;
	}
}
async function exportCsv() {
	if (community) await staffApi.exportCsv(community.id, `${community.slug}-places.csv`);
}
</script>

<PageHeader title="Review queue" subtitle={suggestions.items.length || images.items.length ? `${suggestions.items.length}${suggestions.hasMore ? "+" : ""} suggestions · ${images.items.length}${images.hasMore ? "+" : ""} photos waiting` : "Nothing is waiting"}>
	{#snippet actions()}
		{#if hasRole(me.principal, 'ADMIN')}<Button size="sm" variant="secondary" href="/admin">Admin</Button>{/if}
	{/snippet}
</PageHeader>

{#if session.status === 'loading' || me.loading}<Spinner />
{:else if !session.signedIn}<SignInPrompt action="moderate" />
{:else if !hasRole(me.principal, 'MODERATOR')}
	<EmptyState title="Moderators only" body="An admin can make you a moderator." />
{:else}
	<div class="mb-3">
		<Select bind:value={() => communityId, (v) => setParam('communityId', v)} options={communities.map((c) => ({ value: c.id, label: c.name }))} placeholder="All communities" aria-label="Community" />
	</div>
	<Tabs
		tabs={[
			{ key: 'suggestions', label: 'Suggestions', count: suggestions.hasMore ? undefined : suggestions.items.length },
			{ key: 'images', label: 'Photos', count: images.hasMore ? undefined : images.items.length },
			{ key: 'places', label: 'Places' },
		]}
		bind:active={() => tab, (t) => setParam('tab', t === 'suggestions' ? '' : t)}
	/>

	{#if tab === 'suggestions'}
		{#if suggestions.loading && suggestions.items.length === 0}<Spinner />
		{:else}
			<SuggestionQueue items={suggestions.items} onchanged={reload} />
			<LoadMore hasMore={suggestions.hasMore} busy={suggestions.busy} onclick={() => suggestions.more()} />
		{/if}
	{:else if tab === 'images'}
		{#if images.loading && images.items.length === 0}<Spinner />
		{:else if images.items.length === 0}<EmptyState title="No photos to review" />
		{:else}
			<div class="grid gap-4">
				{#each images.items as img (img.id)}
					<div class="overflow-hidden rounded-card border border-line bg-surface">
						<img src={img.url} alt={img.alt} class="max-h-96 w-full bg-surface-muted object-contain" />
						<div class="flex items-center justify-between gap-2 p-3">
							<p class="truncate text-sm">{img.place.name} <span class="text-ink-muted">· {img.place.community.name}</span></p>
							<div class="flex gap-2">
								<Button size="sm" variant="danger" disabled={moderating === img.id} onclick={() => moderate(img.id, 'REJECTED')}>Reject</Button>
								<Button size="sm" loading={moderating === img.id} onclick={() => moderate(img.id, 'APPROVED')}>Approve</Button>
							</div>
						</div>
					</div>
				{/each}
			</div>
			<LoadMore hasMore={images.hasMore} busy={images.busy} onclick={() => images.more()} />
		{/if}
	{:else if !communityId}
		<EmptyState title="Pick a community" body="Places are listed per community." />
	{:else}
		<div class="space-y-3">
			<div class="flex gap-2">
				<Input type="search" placeholder="Find a place to edit" aria-label="Find a place" bind:value={placeQuery} />
				<Button variant="secondary" onclick={exportCsv}><Icon name="download" />CSV</Button>
			</div>
			{#if places.loading}<Spinner />
			{:else if places.items.length === 0}<EmptyState title="No matching places" />
			{:else}
				<div class="grid gap-3">{#each places.items as p (p.id)}<PlaceCard place={p} href="/staff/places/{p.id}" />{/each}</div>
				<LoadMore hasMore={places.hasMore} busy={places.busy} onclick={() => places.more()} />
			{/if}
		</div>
	{/if}
{/if}
