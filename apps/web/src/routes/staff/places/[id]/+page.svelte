<script lang="ts">
import { hasRole } from '@tercero/authz';
import type { PlaceDetails, PlacePatch, PlaceStatus } from '@tercero/shared';
import { type ComponentProps, untrack } from 'svelte';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import ChangeList from '$features/changes/ChangeList.svelte';
import { toDetails } from '$features/places/details.ts';
import MergePanel from '$features/places/MergePanel.svelte';
import PlaceForm from '$features/places/PlaceForm.svelte';
import { loadTaxonomy } from '$features/places/taxonomy.ts';
import { staffApi } from '$features/staff/api.ts';
import { staffBack } from '$features/staff/back.ts';
import PlacePhotos from '$features/staff/PlacePhotos.svelte';
import SuggestionsList from '$features/staff/SuggestionsList.svelte';
import { Loaded } from '$lib/api/loaded.svelte.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { PlaceChange, StaffPlace } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { urlTab } from '$lib/url/params.svelte.ts';
import { Button, confirmAction, LoadedView, Menu, PageHeader, Tabs, TextLink, toasts } from '$ui';

const id = $derived(page.params.id ?? '');

const tabs = urlTab('edit');
const loaded = new Loaded(async () => {
	const [place, taxonomy] = await Promise.all([staffApi.place(id), loadTaxonomy()]);
	return { place, ...taxonomy };
});
const place = $derived(loaded.value?.place);
const history = new Paged<PlaceChange>((cursor) => staffApi.changes({ placeId: id }, cursor));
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
const show = (changed: Partial<StaffPlace>) => {
	if (loaded.value)
		loaded.value = { ...loaded.value, place: { ...loaded.value.place, ...changed } };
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
		show({ status });
		// Archiving removes the Merge tab, so leave it.
		if (status === 'ARCHIVED' && tabs.active === 'merge') tabs.active = 'edit';
		toasts.push(
			'success',
			{ PUBLISHED: 'Published', CLOSED: 'Marked closed', ARCHIVED: 'Archived' }[status],
		);
		await loaded.reload();
	});
}
async function remove() {
	if (!place) return;
	const yes = await confirmAction({
		title: `Delete ${place.name}?`,
		body: "Its photos, history and saves are deleted too, and you can't undo it. To hide it instead, archive it.",
		action: 'Delete',
		tone: 'danger',
	});
	if (!yes) return;
	await busy.run(async () => {
		await staffApi.deletePlace(id);
		toasts.push('success', 'Deleted');
		await goto(`/staff?tab=places&communityId=${place.communityId}`);
	});
}
const statusHelp = {
	PUBLISHED: 'Published. Everyone can see it.',
	CLOSED: 'Closed for good. Hidden from lists and search, but its link still works.',
	ARCHIVED: 'Archived. Only staff can see it. Publish it to bring it back.',
};
const menu = $derived.by(() => {
	if (!place) return [];
	const items: ComponentProps<typeof Menu>['items'] = [];
	const live = !place.mergedIntoId;
	if (live && place.status === 'PUBLISHED')
		items.push({ label: 'Mark closed for good', onselect: () => setStatus('CLOSED') });
	if (live && place.status !== 'ARCHIVED')
		items.push({ label: 'Archive (hide it)', onselect: () => setStatus('ARCHIVED') });
	if (hasRole(me.principal, 'ADMIN'))
		items.push({ label: 'Delete…', onselect: remove, tone: 'danger' });
	return items;
});
const canMerge = $derived(place && !place.mergedIntoId && place.status !== 'ARCHIVED');
</script>

<PageHeader title={place?.name ?? 'Edit place'} subtitle={place ? statusHelp[place.status] : undefined} back={staffBack(page.url, `/staff?tab=places&communityId=${place?.communityId ?? ''}`)}>
	{#snippet actions()}
		{#if place && place.status !== 'ARCHIVED'}<Button size="sm" variant="ghost" href="/c/{place.community.slug}/p/{place.slug}">View page</Button>{/if}
		{#if place && !place.mergedIntoId && place.status !== 'PUBLISHED'}<Button size="sm" disabled={busy.now} onclick={() => setStatus('PUBLISHED')}>Publish</Button>{/if}
		<Menu items={menu} disabled={busy.now} />
	{/snippet}
</PageHeader>

<LoadedView of={loaded} errorTitle="Couldn't open this place" shape="form">
	{#snippet children({ place, categories, tags })}
	{#if place.mergedInto}<p class="mb-3 text-sm text-ink-muted">Merged into <TextLink href="/c/{place.community.slug}/p/{place.mergedInto.slug}">{place.mergedInto.slug}</TextLink>.</p>{/if}
	<Tabs tabs={[{ key: 'edit', label: 'Edit' }, { key: 'photos', label: 'Photos', count: place.images.length }, { key: 'suggestions', label: 'Suggestions', count: place.waitingSuggestions || undefined }, { key: 'history', label: 'History' }, ...(canMerge ? [{ key: 'merge', label: 'Merge' }] : [])]} bind:active={tabs.active}>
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
		<ChangeList list={history} showPlace={false} />
	{:else if tabs.active === 'merge'}
		<MergePanel placeId={place.id} communityId={place.communityId} name={place.name} />
	{/if}
	</Tabs>
	{/snippet}
</LoadedView>
