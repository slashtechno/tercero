<script lang="ts">
// Everything one person did, one tab per kind. A tab shows only when it has something in it.
import { page } from '$app/state';
import PhotoCard from '$features/images/PhotoCard.svelte';
import EventLine from '$features/places/EventLine.svelte';
import { eventSummary } from '$features/places/event-summary.ts';
import PlaceCard from '$features/places/PlaceCard.svelte';
import { staffApi } from '$features/staff/api.ts';
import { fromHere } from '$features/staff/back.ts';
import SuggestionCard from '$features/suggestions/SuggestionCard.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type {
	AdminUserDetail,
	QueueItem,
	UserChange,
	UserCheckIn,
	UserImage,
	UserPlace,
} from '$lib/api/types.ts';
import { urlTab } from '$lib/url/params.svelte.ts';
import { Badge, Button, EmptyState, PagedList, Tabs, TextLink } from '$ui';

let { user }: { user: AdminUserDetail } = $props();
// The parent recreates this component for another person, so the id never changes here.
// svelte-ignore state_referenced_locally
const id = user.id;
const request = (cursor?: string) => ({ param: { id }, query: { cursor } });
const of = api.admin.users[':id'];

const suggestions = new Paged<QueueItem>((cursor) =>
	staffApi.suggestions({ status: 'ALL', submittedById: id }, cursor),
);
const reviews = new Paged<QueueItem>((cursor) =>
	staffApi.suggestions({ status: 'ALL', reviewedById: id }, cursor),
);
const places = new Paged<UserPlace>((cursor) => unwrap(of.places.$get(request(cursor))));
const photos = new Paged<UserImage>((cursor) => unwrap(of.images.$get(request(cursor))));
const checkIns = new Paged<UserCheckIn>((cursor) => unwrap(of['check-ins'].$get(request(cursor))));
const changes = new Paged<UserChange>((cursor) => unwrap(of.changes.$get(request(cursor))));

const n = $derived(user._count);
const all = $derived([
	{ key: 'suggestions', label: 'Suggestions', count: n.suggestions, list: suggestions },
	{ key: 'places', label: 'Places added', count: n.createdPlaces, list: places },
	{ key: 'photos', label: 'Photos', count: n.images, list: photos },
	{ key: 'check-ins', label: 'Check-ins', count: n.checkIns, list: checkIns },
	{ key: 'reviews', label: 'Reviews', count: n.reviewedSuggestions, list: reviews },
	{ key: 'changes', label: 'Changes made', count: n.placeEvents, list: changes },
]);
const tabs = $derived(all.filter((t) => t.count > 0));
const inUrl = urlTab('');
/** The tab in the URL, or the first one this person has. */
const active = $derived(tabs.find((t) => t.key === inUrl.active) ?? tabs[0]);
const activeKey = $derived(active?.key);
$effect(() => {
	const list = all.find((t) => t.key === activeKey)?.list;
	list?.reload();
});
async function removePhoto(photo: UserImage) {
	if (!confirm(`Delete this photo of ${photo.place.name}? This cannot be undone.`)) return;
	await staffApi.deleteImage(photo.id);
	photos.items = photos.items.filter((p) => p.id !== photo.id);
}
</script>

{#snippet suggestionRow(s: QueueItem)}<SuggestionCard suggestion={s} showStatus href="/staff/suggestions/{s.id}?{fromHere(page.url)}" />{/snippet}

{#if !active}
	<EmptyState title="No contributions yet" body="Suggestions, places, photos and check-ins show up here." />
{:else}
	<Tabs {tabs} bind:active={() => active.key, (tab) => (inUrl.active = tab)}>
		{#if active.key === 'suggestions'}<PagedList list={suggestions} divided row={suggestionRow} />
		{:else if active.key === 'reviews'}<PagedList list={reviews} divided row={suggestionRow} />
		{:else if active.key === 'places'}
			<PagedList list={places} divided>{#snippet row(p)}<PlaceCard place={p} href="/staff/places/{p.id}?{fromHere(page.url)}" showCommunity />{/snippet}</PagedList>
		{:else if active.key === 'photos'}
			<PagedList list={photos} class="grid gap-3 sm:grid-cols-2">
				{#snippet row(p)}
					<PhotoCard photo={p}>
						{#snippet caption()}<TextLink href="/staff/places/{p.place.id}?{fromHere(page.url)}">{p.place.name}</TextLink> <Badge tone={p.status === 'APPROVED' ? 'brand' : 'warn'}>{p.status.toLowerCase()}</Badge>{/snippet}
						{#snippet actions()}<Button size="sm" variant="ghost" onclick={() => removePhoto(p)}>Delete</Button>{/snippet}
					</PhotoCard>
				{/snippet}
			</PagedList>
		{:else if active.key === 'check-ins'}
			<PagedList list={checkIns} divided>{#snippet row(c)}<EventLine place={c.place} what="confirmed" at={c.createdAt} />{/snippet}</PagedList>
		{:else}
			<PagedList list={changes} divided>{#snippet row(e)}<EventLine place={e.place} what={eventSummary(e)} at={e.createdAt} />{/snippet}</PagedList>
		{/if}
	</Tabs>
{/if}
