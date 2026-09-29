<script lang="ts">
import { page } from '$app/state';
import { toDetails } from '$features/places/details.ts';
import MergePanel from '$features/places/MergePanel.svelte';
import PlaceForm from '$features/places/PlaceForm.svelte';
import PlaceHistory from '$features/places/PlaceHistory.svelte';
import { staffApi } from '$features/staff/api.ts';
import { api, unwrap } from '$lib/api/client.ts';
import type { Category, PlaceHistoryEvent, StaffPlace, Tag } from '$lib/api/types.ts';
import { Button, PageHeader, Spinner, Tabs, toasts } from '$ui';

const id = $derived(page.params.id ?? '');

let tab = $state('edit');
let place = $state<StaffPlace | null>(null);
let history = $state<PlaceHistoryEvent[] | null>(null);
let categories = $state<Category[]>([]);
let tags = $state<Tag[]>([]);

$effect(() => {
	Promise.all([
		staffApi.place(id),
		unwrap(api.public.categories.$get()),
		unwrap(api.public.tags.$get()),
	]).then(([p, c, t]) => {
		place = p;
		categories = c;
		tags = t;
	});
});
$effect(() => {
	if (tab === 'history') staffApi.history(id).then((h) => (history = h));
});

async function save(patch: Record<string, unknown>) {
	place = await staffApi.patchPlace(id, patch);
	toasts.push('success', 'Saved');
}
async function setStatus(status: 'PUBLISHED' | 'ARCHIVED' | 'CLOSED') {
	await staffApi.setStatus(id, status);
	place = await staffApi.place(id);
	toasts.push('success', `Marked ${status.toLowerCase()}`);
}
</script>

<PageHeader title={place?.name ?? 'Edit place'} subtitle={place ? `Status: ${place.status.toLowerCase()}` : undefined} back="/staff">
	{#snippet actions()}
		{#if place && !place.mergedIntoId}
			{#if place.status !== 'PUBLISHED'}<Button size="sm" variant="secondary" onclick={() => setStatus('PUBLISHED')}>Publish</Button>{/if}
			{#if place.status === 'PUBLISHED'}<Button size="sm" variant="secondary" onclick={() => setStatus('CLOSED')}>Closed</Button>{/if}
			{#if place.status !== 'ARCHIVED'}<Button size="sm" variant="danger" onclick={() => setStatus('ARCHIVED')}>Archive</Button>{/if}
		{/if}
	{/snippet}
</PageHeader>

{#if !place}<Spinner />
{:else}
	{#if place.mergedInto}<p class="mb-3 text-sm text-ink-muted">Merged into <a class="text-brand underline" href="/c/{place.community.slug}/p/{place.mergedInto.slug}">{place.mergedInto.slug}</a>.</p>{/if}
	<Tabs tabs={[{ key: 'edit', label: 'Edit' }, { key: 'history', label: 'History' }, { key: 'merge', label: 'Merge' }]} bind:active={tab} />
	{#if tab === 'edit'}
		<PlaceForm {categories} {tags} partial initial={toDetails(place)} defaultCenter={{ lat: place.lat, lng: place.lng }} submitLabel="Save changes" onsubmit={save} />
	{:else if tab === 'history'}
		{#if !history}<Spinner />{:else}<PlaceHistory events={history} />{/if}
	{:else}
		<MergePanel placeId={place.id} communityId={place.communityId} name={place.name} />
	{/if}
{/if}
