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
import PlaceInfo from '$features/places/PlaceInfo.svelte';
import { loadTaxonomy } from '$features/places/taxonomy.ts';
import { staffApi } from '$features/staff/api.ts';
import { staffBack } from '$features/staff/back.ts';
import PlacePhotos from '$features/staff/PlacePhotos.svelte';
import SuggestionsList from '$features/staff/SuggestionsList.svelte';
import { sendSuggestion } from '$features/suggestions/send.ts';
import { Loaded } from '$lib/api/loaded.svelte.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { PlaceChange, StaffPlace } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { urlTab } from '$lib/url/params.svelte.ts';
import {
	Button,
	confirmAction,
	Icon,
	LoadedView,
	Menu,
	PageHeader,
	Tabs,
	TextLink,
	Time,
	toasts,
} from '$ui';

const id = $derived(page.params.id ?? '');

// It opens on what is known. Changing it is a button away, so a link to a place never lands in a form.
const tabs = urlTab('details');
/** This page without a tab, which keeps where the person came from. */
const details = $derived.by(() => {
	const url = new URL(page.url);
	url.searchParams.delete('tab');
	url.searchParams.delete('focus');
	return url.pathname + url.search;
});
const acting = $derived(tabs.active === 'edit' || tabs.active === 'merge');
const loaded = new Loaded(async () => {
	const [place, taxonomy] = await Promise.all([staffApi.place(id), loadTaxonomy()]);
	return { place, ...taxonomy };
});
const place = $derived(loaded.value?.place);
const history = new Paged<PlaceChange>((cursor) => staffApi.changes({ placeId: id }, cursor));
const busy = new Busy();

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
		toasts.push('success', 'Saved');
		await goto(details, { replaceState: true });
	});
}
async function suggest(_: PlaceDetails, payload: PlacePatch) {
	await busy.run(async () => {
		await sendSuggestion({ type: 'UPDATE_PLACE', placeId: id, payload, note: '' });
		await goto(details, { replaceState: true });
		await loaded.reload();
	});
}
async function setStatus(status: PlaceStatus) {
	await busy.run(async () => {
		await staffApi.setStatus(id, status);
		// Show the new status even if the reload below fails.
		show({ status });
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
const canMerge = $derived(place && !place.mergedIntoId && place.status !== 'ARCHIVED');
const menu = $derived.by(() => {
	if (!place) return [];
	const items: ComponentProps<typeof Menu>['items'] = [];
	const live = !place.mergedIntoId;
	if (live && place.status === 'PUBLISHED')
		items.push({ label: 'Mark closed for good', onselect: () => setStatus('CLOSED') });
	if (live && place.status !== 'ARCHIVED')
		items.push({ label: 'Archive (hide it)', onselect: () => setStatus('ARCHIVED') });
	if (canMerge)
		items.push({ label: 'Merge a duplicate…', onselect: () => (tabs.active = 'merge') });
	if (hasRole(me.principal, 'ADMIN'))
		items.push({ label: 'Delete…', onselect: remove, tone: 'danger' });
	return items;
});
</script>

<PageHeader title={acting && place ? `${tabs.active === 'edit' ? 'Edit' : 'Merge'} ${place.name}` : (place?.name ?? 'Place')} subtitle={place && !acting ? statusHelp[place.status] : undefined} back={acting ? details : staffBack(page.url, `/staff?tab=places&communityId=${place?.communityId ?? ''}`)}>
	{#snippet actions()}
		{#if !acting}
		{#if place && place.status !== 'ARCHIVED'}<Button size="sm" variant="ghost" href="/c/{place.community.slug}/p/{place.slug}">View page</Button>{/if}
		{#if place && !place.mergedIntoId && place.status !== 'PUBLISHED'}<Button size="sm" disabled={busy.now} onclick={() => setStatus('PUBLISHED')}>Publish</Button>{/if}
		{#if place && !place.mergedIntoId}<Button size="sm" variant="secondary" onclick={() => (tabs.active = 'edit')}><Icon name="wrench" />Edit</Button>{/if}
		<Menu items={menu} disabled={busy.now} />
		{/if}
	{/snippet}
</PageHeader>

<LoadedView of={loaded} errorTitle="Couldn't open this place" shape="form">
	{#snippet children({ place, categories, tags })}
	{#if place.mergedInto}<p class="mb-3 text-sm text-ink-muted">Merged into <TextLink href="/c/{place.community.slug}/p/{place.mergedInto.slug}">{place.mergedInto.slug}</TextLink>.</p>{/if}
	{#if tabs.active === 'edit'}
		<PlaceForm {categories} {tags} baseline={toDetails(place)} defaultCenter={{ lat: place.lat, lng: place.lng }} timezone={place.community.timezone} submitLabel="Save changes" onsubmit={save} onsuggest={suggest} disabled={busy.now} />
	{:else if tabs.active === 'merge'}
		<MergePanel placeId={place.id} communityId={place.communityId} name={place.name} />
	{:else}
		<Tabs tabs={[{ key: 'details', label: 'Details' }, { key: 'history', label: 'Changes' }, { key: 'suggestions', label: 'Suggestions', count: place.waitingSuggestions || undefined }, { key: 'photos', label: 'Photos', count: place.images.length }]} bind:active={tabs.active}>
			{#if tabs.active === 'photos'}
				<PlacePhotos {place} onchanged={() => loaded.reload()} />
			{:else if tabs.active === 'suggestions'}
				{#key place.id}<SuggestionsList placeId={place.id} />{/key}
			{:else if tabs.active === 'history'}
				<ChangeList list={history} showPlace={false} />
			{:else}
				<div class="space-y-5">
					<p class="text-sm text-ink-muted">{place.category.name} in {place.community.name}{#if place.address}{' · '}{place.address}{:else}{' · '}<span class="text-warn">No address</span>{/if}. {#if place.verifiedAt}Last confirmed <Time at={place.verifiedAt} />.{:else}Not confirmed yet.{/if}</p>
					<PlaceInfo {place} suggestHref="?tab=edit" />
				</div>
			{/if}
		</Tabs>
	{/if}
	{/snippet}
</LoadedView>
