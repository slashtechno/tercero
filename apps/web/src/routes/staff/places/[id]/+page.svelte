<script lang="ts">
import { hasRole } from '@tercero/authz';
import { untrack } from 'svelte';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { toDetails } from '$features/places/details.ts';
import MergePanel from '$features/places/MergePanel.svelte';
import PlaceForm from '$features/places/PlaceForm.svelte';
import PlaceHistory from '$features/places/PlaceHistory.svelte';
import { staffApi } from '$features/staff/api.ts';
import { api, errorMessage, unwrap } from '$lib/api/client.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { Category, PlaceHistoryEvent, StaffPlace, Tag } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { Button, EmptyState, Loading, PageHeader, Tabs, TextLink, toasts } from '$ui';

const id = $derived(page.params.id ?? '');

let tab = $state('edit');
let place = $state<StaffPlace | null>(null);
const history = new Paged<PlaceHistoryEvent>((cursor) => staffApi.history(id, cursor));
let categories = $state<Category[]>([]);
let tags = $state<Tag[]>([]);
let loadError = $state<string | null>(null);
let busy = $state(false);
// Bumped after each save so the form reseeds from the saved place.
let saves = $state(0);

// Runs again when a merge navigates to another place on this same route: start that page fresh.
$effect(() => {
	const placeId = id;
	[place, loadError, tab] = [null, null, 'edit'];
	untrack(() => history.reset());
	Promise.all([
		staffApi.place(placeId),
		unwrap(api.public.categories.$get()),
		unwrap(api.public.tags.$get()),
	])
		.then(([p, c, t]) => {
			[place, categories, tags] = [p, c, t];
		})
		.catch((err) => (loadError = errorMessage(err, 'Could not load')));
});
$effect(() => {
	if (tab === 'history') untrack(() => history.reload());
});

// One write at a time: the header buttons and the form's save button all wait on `busy`.
async function save(patch: Record<string, unknown>) {
	busy = true;
	try {
		place = await staffApi.patchPlace(id, patch);
		saves++;
		toasts.push('success', 'Saved');
	} finally {
		busy = false;
	}
}
async function setStatus(status: 'PUBLISHED' | 'ARCHIVED' | 'CLOSED') {
	busy = true;
	try {
		await staffApi.setStatus(id, status);
		// Show the new status even if the reload below fails.
		if (place) place = { ...place, status };
		// Archiving removes the Merge tab, so leave it.
		if (status === 'ARCHIVED' && tab === 'merge') tab = 'edit';
		toasts.push('success', `Marked ${status.toLowerCase()}`);
		place = await staffApi.place(id);
	} finally {
		busy = false;
	}
}
async function remove() {
	if (
		!place ||
		!confirm(
			`Delete “${place.name}” for good? Its photos, history and favorites go too. This cannot be undone.`,
		)
	)
		return;
	busy = true;
	try {
		await staffApi.deletePlace(id);
		toasts.push('success', 'Deleted');
		await goto(`/staff?tab=places&communityId=${place.communityId}`);
	} finally {
		busy = false;
	}
}
const statusHelp = {
	PUBLISHED: 'Visible to everyone.',
	CLOSED: 'Still reachable, with a “Reported closed” badge. Left out of lists and search.',
	ARCHIVED: 'Hidden from everyone but staff. Nothing is deleted. Publish brings it back.',
};
const canMerge = $derived(place && !place.mergedIntoId && place.status !== 'ARCHIVED');
</script>

<PageHeader title={place?.name ?? 'Edit place'} subtitle={place ? `Status: ${place.status.toLowerCase()}. ${statusHelp[place.status]}` : undefined} back="/staff?tab=places&communityId={place?.communityId ?? ''}">
	{#snippet actions()}
		{#if place && !place.mergedIntoId}
			{#if place.status !== 'PUBLISHED'}<Button size="sm" variant="secondary" disabled={busy} onclick={() => setStatus('PUBLISHED')}>Publish</Button>{/if}
			{#if place.status === 'PUBLISHED'}<Button size="sm" variant="secondary" disabled={busy} onclick={() => setStatus('CLOSED')}>Mark closed</Button>{/if}
			{#if place.status !== 'ARCHIVED'}<Button size="sm" variant="secondary" disabled={busy} onclick={() => setStatus('ARCHIVED')}>Archive</Button>{/if}
		{/if}
		{#if place && hasRole(me.principal, 'ADMIN')}<Button size="sm" variant="danger" disabled={busy} onclick={remove}>Delete</Button>{/if}
	{/snippet}
</PageHeader>

{#if loadError}<EmptyState title="Couldn't open this place" body={loadError}><Button href="/staff?tab=places">Back to places</Button></EmptyState>
{:else if !place}<Loading shape="form" />
{:else}
	{#if place.mergedInto}<p class="mb-3 text-sm text-ink-muted">Merged into <TextLink href="/c/{place.community.slug}/p/{place.mergedInto.slug}">{place.mergedInto.slug}</TextLink>.</p>{/if}
	<Tabs tabs={[{ key: 'edit', label: 'Edit' }, { key: 'history', label: 'History' }, ...(canMerge ? [{ key: 'merge', label: 'Merge' }] : [])]} bind:active={tab}>
	<!-- Hidden rather than unmounted, so peeking at History keeps unsaved edits. -->
	<div class:hidden={tab !== 'edit'}>
		{#key saves}
			<PlaceForm {categories} {tags} partial initial={toDetails(place)} defaultCenter={{ lat: place.lat, lng: place.lng }} timezone={place.community.timezone} submitLabel="Save changes" onsubmit={save} disabled={busy} />
		{/key}
	</div>
	{#if tab === 'history'}
		<PlaceHistory {history} />
	{:else if tab === 'merge'}
		<MergePanel placeId={place.id} communityId={place.communityId} name={place.name} />
	{/if}
	</Tabs>
{/if}
