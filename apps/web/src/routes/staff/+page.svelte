<script lang="ts">
// The moderator's home. Each tab is a component in $features/staff.
import { hasRole } from '@tercero/authz';
import { untrack } from 'svelte';
import { page } from '$app/state';
import { staffApi } from '$features/staff/api.ts';
import ChangesTab from '$features/staff/ChangesTab.svelte';
import PhotoQueue from '$features/staff/PhotoQueue.svelte';
import PlacesTab from '$features/staff/PlacesTab.svelte';
import { waiting } from '$features/staff/waiting.svelte.ts';
import SuggestionQueue from '$features/suggestions/SuggestionQueue.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { Loaded } from '$lib/api/loaded.svelte.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { PendingImage, QueueItem } from '$lib/api/types.ts';
import { RequireRole } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { listText, plural } from '$lib/format/text.ts';
import { setUrlParam, urlTab } from '$lib/url/params.svelte.ts';
import { Button, Note, PageHeader, Select, Tabs } from '$ui';

// Filter and tab live in the URL so returning from a review keeps them (`/staff?communityId=…&tab=…`). No community
// means all of them.
const communityId = $derived(page.url.searchParams.get('communityId') || undefined);
const tabs = urlTab('suggestions');

const communities = new Loaded(() => unwrap(api.public.communities.$get()));
const community = $derived(communities.value?.find((c) => c.id === communityId));
$effect(() => {
	communities.reload();
});

// Both waiting lists load with the page, because the tabs show their counts.
const suggestions = new Paged<QueueItem>((cursor) =>
	staffApi.suggestions({ status: 'PENDING', communityId }, cursor),
);
const images = new Paged<PendingImage>((cursor) => staffApi.pendingImages(communityId, cursor));
const queues = [suggestions, images];
$effect(() => {
	void communityId;
	const allowed = hasRole(me.principal, 'MODERATOR');
	// Clear the lists first: old rows must not stay on screen (and selectable) under a new filter.
	untrack(() => {
		for (const list of queues) {
			list.reset();
			if (allowed) list.reload();
		}
	});
});
const cities = $derived(communities.value ?? []);
const summary = $derived.by(() => {
	const parts = [
		waiting.suggestions && plural(waiting.suggestions, 'suggestion'),
		waiting.photos && plural(waiting.photos, 'photo'),
	].filter((part) => part !== 0);
	return parts.length ? `${listText(parts as string[])} waiting` : undefined;
});
</script>

<PageHeader title="Staff" subtitle={summary}>
	{#snippet actions()}
		{#if hasRole(me.principal, 'ADMIN')}<Button size="sm" variant="secondary" href="/admin">Admin</Button>{/if}
	{/snippet}
</PageHeader>

<RequireRole role="MODERATOR" denied={{ title: 'Moderators only', body: 'An admin can make you a moderator.' }}>
	{#if communities.error}
		<Note tone="warn">Couldn't load the cities. You can still review everything. <button type="button" class="underline" onclick={() => communities.reload()}>Try again</button> to filter by city.</Note>
	{/if}
	<!-- With one city there is nothing to filter. -->
	{#if cities.length > 1}
	<div class="mb-3 sm:max-w-60">
		<Select bind:value={() => communityId ?? '', (v) => setUrlParam('communityId', v)} options={cities.map((c) => ({ value: c.id, label: c.name }))} placeholder="All cities" aria-label="City" />
	</div>
	{/if}
	<Tabs
		tabs={[
			{ key: 'suggestions', label: 'Suggestions', count: suggestions.hasMore ? undefined : suggestions.items.length },
			{ key: 'images', label: 'Photos', count: images.hasMore ? undefined : images.items.length },
			{ key: 'places', label: 'Places' },
			{ key: 'changes', label: 'Changes' },
		]}
		bind:active={tabs.active}
	>
	{#if tabs.active === 'images'}<PhotoQueue list={images} />
	{:else if tabs.active === 'places'}<PlacesTab {communityId} {community} />
	{:else if tabs.active === 'changes'}<ChangesTab {communityId} />
	{:else}<SuggestionQueue list={suggestions} onchanged={() => { suggestions.reload(); waiting.refresh(); }} />{/if}
	</Tabs>
</RequireRole>
