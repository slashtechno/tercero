<script lang="ts">
import { hasRole } from '@tercero/authz';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import PlaceCard from '$features/places/PlaceCard.svelte';
import { staffApi } from '$features/staff/api.ts';
import SuggestionQueue from '$features/suggestions/SuggestionQueue.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import type { Community, PendingImage, PlaceSummary, QueueItem } from '$lib/api/types.ts';
import { SignInPrompt, session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { Button, EmptyState, Icon, Input, PageHeader, Select, Spinner, Tabs, toasts } from '$ui';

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
let suggestions = $state<QueueItem[] | null>(null);
let moreSuggestions = $state(false);
let images = $state<PendingImage[] | null>(null);
let places = $state<PlaceSummary[] | null>(null);
let placeQuery = $state('');
let moderating = $state<string | null>(null);

const community = $derived(communities.find((c) => c.id === communityId));

$effect(() => {
	unwrap(api.public.communities.$get()).then((c) => (communities = c));
});
const reload = async () => {
	const filter = communityId;
	const [s, i] = await Promise.all([
		staffApi.queue('PENDING', filter || undefined),
		staffApi.pendingImages(filter || undefined),
	]);
	if (filter !== communityId) return; // the filter changed while loading
	suggestions = s.items;
	moreSuggestions = s.nextCursor !== null;
	images = i;
};
$effect(() => {
	if (hasRole(me.principal, 'MODERATOR')) reload();
});
// Search as you type: debounced, and responses for an older query or community are dropped.
$effect(() => {
	if (tab !== 'places' || !communityId) return;
	const [cid, q] = [communityId, placeQuery];
	places = null;
	const t = setTimeout(async () => {
		const p = await staffApi.places(cid, q);
		if (cid === communityId && q === placeQuery) places = p.items;
	}, 250);
	return () => clearTimeout(t);
});

async function moderate(id: string, status: 'APPROVED' | 'REJECTED') {
	moderating = id;
	try {
		await staffApi.moderateImage(id, status);
		toasts.push('success', status === 'APPROVED' ? 'Photo approved' : 'Photo rejected');
		images = images?.filter((i) => i.id !== id) ?? null;
	} finally {
		moderating = null;
	}
}
async function exportCsv() {
	if (community) await staffApi.exportCsv(community.id, `${community.slug}-places.csv`);
}
</script>

<PageHeader title="Moderation" subtitle="Every community; filter to focus on one">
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
			{ key: 'suggestions', label: 'Suggestions', count: suggestions?.length },
			{ key: 'images', label: 'Photos', count: images?.length },
			{ key: 'places', label: 'Places' },
		]}
		bind:active={() => tab, (t) => setParam('tab', t === 'suggestions' ? '' : t)}
	/>

	{#if tab === 'suggestions'}
		{#if !suggestions}<Spinner />
		{:else}
			{#if moreSuggestions}<p class="mb-2 text-sm text-ink-muted">Showing the oldest {suggestions.length}; more are waiting.</p>{/if}
			<SuggestionQueue items={suggestions} onchanged={reload} />
		{/if}
	{:else if tab === 'images'}
		{#if !images}<Spinner />
		{:else if images.length === 0}<EmptyState title="No photos to review" />
		{:else}
			<div class="grid gap-4">
				{#each images as img (img.id)}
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
		{/if}
	{:else if !communityId}
		<EmptyState title="Pick a community" body="Places are listed per community." />
	{:else}
		<div class="space-y-3">
			<div class="flex gap-2">
				<Input type="search" placeholder="Find a place to edit" aria-label="Find a place" bind:value={placeQuery} />
				<Button variant="secondary" onclick={exportCsv}><Icon name="download" />CSV</Button>
			</div>
			{#if !places}<Spinner />
			{:else if places.length === 0}<EmptyState title="No matching places" />
			{:else}<div class="grid gap-3">{#each places as p (p.id)}<PlaceCard place={p} href="/staff/places/{p.id}" />{/each}</div>{/if}
		</div>
	{/if}
{/if}
