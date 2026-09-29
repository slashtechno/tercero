<script lang="ts">
import { hasRole } from '@tercero/authz';
import PlaceCard from '$features/places/PlaceCard.svelte';
import { staffApi } from '$features/staff/api.ts';
import CommunityFilter from '$features/staff/CommunityFilter.svelte';
import SuggestionQueue from '$features/suggestions/SuggestionQueue.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import type { Community, PendingImage, PlaceSummary, Suggestion } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { Button, EmptyState, Icon, Input, PageHeader, Spinner, Tabs, toasts } from '$ui';

let tab = $state('suggestions');
let communityId = $state('');
let communities = $state<Community[]>([]);
let suggestions = $state<Suggestion[] | null>(null);
let images = $state<PendingImage[] | null>(null);
let places = $state<PlaceSummary[] | null>(null);
let placeQuery = $state('');

const community = $derived(communities.find((c) => c.id === communityId));

$effect(() => {
	unwrap(api.public.communities.$get()).then((c) => (communities = c));
});
const reload = async () => {
	const filter = communityId || undefined;
	const [s, i] = await Promise.all([
		staffApi.queue('PENDING', filter),
		staffApi.pendingImages(filter),
	]);
	suggestions = s.items;
	images = i;
};
$effect(() => {
	if (hasRole(me.principal, 'MODERATOR')) reload();
});
$effect(() => {
	if (tab === 'places' && communityId)
		staffApi.places(communityId, placeQuery).then((p) => (places = p.items));
});

async function moderate(id: string, status: 'APPROVED' | 'REJECTED') {
	await staffApi.moderateImage(id, status);
	toasts.push('success', status === 'APPROVED' ? 'Photo approved' : 'Photo rejected');
	images = images?.filter((i) => i.id !== id) ?? null;
}
async function exportCsv() {
	if (!community) return;
	try {
		await staffApi.exportCsv(community.id, `${community.slug}-places.csv`);
	} catch (err) {
		toasts.push('error', err instanceof Error ? err.message : 'Export failed');
	}
}
</script>

<PageHeader title="Moderation" subtitle="Every community; filter to focus on one">
	{#snippet actions()}
		{#if hasRole(me.principal, 'ADMIN')}<Button size="sm" variant="secondary" href="/admin">Admin</Button>{/if}
	{/snippet}
</PageHeader>

{#if me.loading}<Spinner />
{:else if !hasRole(me.principal, 'MODERATOR')}
	<EmptyState title="Moderators only" body="An admin can make you a moderator." />
{:else}
	<div class="mb-3"><CommunityFilter {communities} bind:value={communityId} /></div>
	<Tabs
		tabs={[
			{ key: 'suggestions', label: 'Suggestions', count: suggestions?.length },
			{ key: 'images', label: 'Photos', count: images?.length },
			{ key: 'places', label: 'Places' },
		]}
		bind:active={tab}
	/>

	{#if tab === 'suggestions'}
		{#if !suggestions}<Spinner />{:else}<SuggestionQueue items={suggestions} onchanged={reload} />{/if}
	{:else if tab === 'images'}
		{#if !images}<Spinner />
		{:else if images.length === 0}<EmptyState title="No photos to review" />
		{:else}
			<div class="grid gap-4">
				{#each images as img (img.id)}
					<div class="overflow-hidden rounded-card border border-line bg-surface">
						<img src={img.url} alt={img.alt} class="max-h-72 w-full object-cover" />
						<div class="flex items-center justify-between gap-2 p-3">
							<p class="truncate text-sm">{img.place.name} <span class="text-ink-muted">· {img.place.community.name}</span></p>
							<div class="flex gap-2">
								<Button size="sm" variant="danger" onclick={() => moderate(img.id, 'REJECTED')}>Reject</Button>
								<Button size="sm" onclick={() => moderate(img.id, 'APPROVED')}>Approve</Button>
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
				<Input type="search" placeholder="Find a place to edit" bind:value={placeQuery} />
				<Button variant="secondary" onclick={exportCsv}><Icon name="download" />CSV</Button>
			</div>
			{#if !places}<Spinner />
			{:else}<div class="grid gap-3">{#each places as p (p.id)}<PlaceCard place={p} href="/staff/places/{p.id}" />{/each}</div>{/if}
		</div>
	{/if}
{/if}
