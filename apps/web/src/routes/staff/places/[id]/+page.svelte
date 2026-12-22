<script lang="ts">
import { hasRole } from '@tercero/authz';
import type { PlaceDetails, PlacePatch, PlaceStatus } from '@tercero/shared';
import { untrack } from 'svelte';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { toDetails } from '$features/places/details.ts';
import MergePanel from '$features/places/MergePanel.svelte';
import PlaceForm from '$features/places/PlaceForm.svelte';
import PlaceHistory from '$features/places/PlaceHistory.svelte';
import { loadTaxonomy } from '$features/places/taxonomy.ts';
import { staffApi } from '$features/staff/api.ts';
import { staffBack } from '$features/staff/back.ts';
import PlacePhotos from '$features/staff/PlacePhotos.svelte';
import SuggestionsList from '$features/staff/SuggestionsList.svelte';
import { Loaded } from '$lib/api/loaded.svelte.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { PlaceHistoryEvent, StaffPlace } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { urlTab } from '$lib/url/params.svelte.ts';
import { Button, LoadedView, PageHeader, Tabs, TextLink, toasts } from '$ui';

const id = $derived(page.params.id ?? '');

const tabs = urlTab('edit');
const loaded = new Loaded(async () => {
	const [place, taxonomy] = await Promise.all([staffApi.place(id), loadTaxonomy()]);
	return { place, ...taxonomy };
});
const place = $derived(loaded.value?.place);
const history = new Paged<PlaceHistoryEvent>((cursor) => staffApi.history(id, cursor));
const busy = new Busy();
// Bumped after each save so the form reseeds from the saved place.
let saves = $state(0);

// Runs again when a merge navigates to another place on this same route: start that page fresh.
$effect(() => {
	void id;
	untrack(() => {
		history.reset();
		loaded.reset();
		loaded.reload();
	});
});
$effect(() => {
	void id;
	if (tabs.active === 'history') untrack(() => history.reload());
});
const show = (changed: StaffPlace) => {
	if (loaded.value) loaded.value = { ...loaded.value, place: changed };
};

// One write at a time: the header buttons and the form's save button all wait on `busy`.
async function save(_: PlaceDetails, change: PlacePatch) {
	await busy.run(async () => {
		show(await staffApi.patchPlace(id, change));
		saves++;
		toasts.push('success', 'Saved');
	});
}
async function setStatus(status: PlaceStatus) {
	await busy.run(async () => {
		await staffApi.setStatus(id, status);
		// Show the new status even if the reload below fails.
		if (place) show({ ...place, status });
		// Archiving removes the Merge tab, so leave it.
		if (status === 'ARCHIVED' && tabs.active === 'merge') tabs.active = 'edit';
		toasts.push('success', `Marked ${status.toLowerCase()}`);
		await loaded.reload();
	});
}
async function remove() {
	if (
		!place ||
		!confirm(
			`Delete “${place.name}” for good? Its photos, history and favorites go too. This cannot be undone.`,
		)
	)
		return;
	await busy.run(async () => {
		await staffApi.deletePlace(id);
		toasts.push('success', 'Deleted');
		await goto(`/staff?tab=places&communityId=${place.communityId}`);
	});
}
const statusHelp = {
	PUBLISHED: 'Visible to everyone.',
	CLOSED: 'Still reachable, with a “Reported closed” badge. Left out of lists and search.',
	ARCHIVED: 'Hidden from everyone but staff. Nothing is deleted. Publish brings it back.',
};
const canMerge = $derived(place && !place.mergedIntoId && place.status !== 'ARCHIVED');
</script>

<PageHeader title={place?.name ?? 'Edit place'} subtitle={place ? `Status: ${place.status.toLowerCase()}. ${statusHelp[place.status]}` : undefined} back={staffBack(page.url, `/staff?tab=places&communityId=${place?.communityId ?? ''}`)}>
	{#snippet actions()}
		{#if place && place.status !== 'ARCHIVED'}<Button size="sm" variant="ghost" href="/c/{place.community.slug}/p/{place.slug}">View</Button>{/if}
		{#if place && !place.mergedIntoId}
			{#if place.status !== 'PUBLISHED'}<Button size="sm" variant="secondary" disabled={busy.now} onclick={() => setStatus('PUBLISHED')}>Publish</Button>{/if}
			{#if place.status === 'PUBLISHED'}<Button size="sm" variant="secondary" disabled={busy.now} onclick={() => setStatus('CLOSED')}>Mark closed</Button>{/if}
			{#if place.status !== 'ARCHIVED'}<Button size="sm" variant="secondary" disabled={busy.now} onclick={() => setStatus('ARCHIVED')}>Archive</Button>{/if}
		{/if}
		{#if place && hasRole(me.principal, 'ADMIN')}<Button size="sm" variant="danger" disabled={busy.now} onclick={remove}>Delete</Button>{/if}
	{/snippet}
</PageHeader>

<LoadedView of={loaded} errorTitle="Couldn't open this place" shape="form">
	{#snippet children({ place, categories, tags })}
	{#if place.mergedInto}<p class="mb-3 text-sm text-ink-muted">Merged into <TextLink href="/c/{place.community.slug}/p/{place.mergedInto.slug}">{place.mergedInto.slug}</TextLink>.</p>{/if}
	<Tabs tabs={[{ key: 'edit', label: 'Edit' }, { key: 'photos', label: 'Photos', count: place.images.length }, { key: 'suggestions', label: 'Suggestions' }, { key: 'history', label: 'History' }, ...(canMerge ? [{ key: 'merge', label: 'Merge' }] : [])]} bind:active={tabs.active}>
	<!-- Hidden rather than unmounted, so peeking at History keeps unsaved edits. -->
	<div class:hidden={tabs.active !== 'edit'}>
		{#key saves}
			<PlaceForm {categories} {tags} baseline={toDetails(place)} defaultCenter={{ lat: place.lat, lng: place.lng }} timezone={place.community.timezone} submitLabel="Save changes" onsubmit={save} disabled={busy.now} />
		{/key}
	</div>
	{#if tabs.active === 'photos'}
		<PlacePhotos {place} onchanged={() => loaded.reload()} />
	{:else if tabs.active === 'suggestions'}
		{#key place.id}<SuggestionsList placeId={place.id} />{/key}
	{:else if tabs.active === 'history'}
		<PlaceHistory {history} {categories} {tags} />
	{:else if tabs.active === 'merge'}
		<MergePanel placeId={place.id} communityId={place.communityId} name={place.name} />
	{/if}
	</Tabs>
	{/snippet}
</LoadedView>
