<script lang="ts">
import { can } from '@tercero/authz';
import { page } from '$app/state';
import PlaceCard from '$features/places/PlaceCard.svelte';
import SuggestionCard from '$features/suggestions/SuggestionCard.svelte';
import type { PendingImage, PlaceSummary, Suggestion } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { Button, EmptyState, Input, PageHeader, Spinner, Tabs, toasts } from '$ui';
import { staffFor } from './queue.svelte.ts';

const communityId = $derived(page.params.communityId ?? '');
const staff = $derived(staffFor(communityId));

let tab = $state('suggestions');
let suggestions = $state<Suggestion[] | null>(null);
let images = $state<PendingImage[] | null>(null);
let places = $state<PlaceSummary[] | null>(null);
let placeQuery = $state('');

const reload = async () => {
	const [s, i] = await Promise.all([staff.suggestions(), staff.pendingImages()]);
	suggestions = s.items;
	images = i;
};
$effect(() => {
	reload();
});
$effect(() => {
	if (tab === 'places') staff.listPlaces(placeQuery).then((p) => (places = p.items));
});

async function moderate(id: string, status: 'APPROVED' | 'REJECTED') {
	await staff.moderateImage(id, status);
	toasts.push('success', status === 'APPROVED' ? 'Photo approved' : 'Photo rejected');
	images = images?.filter((i) => i.id !== id) ?? null;
}
</script>

<PageHeader title="Review queue" back="/staff">
	{#snippet actions()}
		{#if can(me.principal, 'community:members', { communityId })}
			<Button size="sm" variant="secondary" href="/staff/{communityId}/members">Members</Button>
		{/if}
	{/snippet}
</PageHeader>

<Tabs
	tabs={[
		{ key: 'suggestions', label: 'Suggestions', count: suggestions?.length },
		{ key: 'images', label: 'Photos', count: images?.length },
		{ key: 'places', label: 'Places' },
	]}
	bind:active={tab}
/>

{#if tab === 'suggestions'}
	{#if !suggestions}<Spinner />
	{:else if suggestions.length === 0}<EmptyState title="Queue is empty" body="Nothing pending. Nice." />
	{:else}<div class="grid gap-3">{#each suggestions as s (s.id)}<SuggestionCard suggestion={s} href="/staff/{communityId}/suggestions/{s.id}" />{/each}</div>{/if}
{:else if tab === 'images'}
	{#if !images}<Spinner />
	{:else if images.length === 0}<EmptyState title="No photos to review" />
	{:else}
		<div class="grid gap-4">
			{#each images as img (img.id)}
				<div class="overflow-hidden rounded-card border border-line bg-surface">
					<img src={img.url} alt={img.alt} class="max-h-72 w-full object-cover" />
					<div class="flex items-center justify-between gap-2 p-3">
						<p class="truncate text-sm">{img.place.name}</p>
						<div class="flex gap-2">
							<Button size="sm" variant="danger" onclick={() => moderate(img.id, 'REJECTED')}>Reject</Button>
							<Button size="sm" onclick={() => moderate(img.id, 'APPROVED')}>Approve</Button>
						</div>
					</div>
				</div>
			{/each}
		</div>
	{/if}
{:else}
	<div class="space-y-3">
		<Input type="search" placeholder="Find a place to edit" bind:value={placeQuery} />
		{#if !places}<Spinner />
		{:else}<div class="grid gap-3">{#each places as p (p.id)}<PlaceCard place={p} href="/staff/{communityId}/places/{p.id}" />{/each}</div>{/if}
	</div>
{/if}
