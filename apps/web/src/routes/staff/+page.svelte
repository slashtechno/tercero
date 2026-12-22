<script lang="ts">
// The moderator's home. Each tab is a component in $features/staff.
import { hasRole } from '@tercero/authz';
import { untrack } from 'svelte';
import { page } from '$app/state';
import ActivityTab from '$features/staff/ActivityTab.svelte';
import { staffApi } from '$features/staff/api.ts';
import PhotoQueue from '$features/staff/PhotoQueue.svelte';
import PlacesTab from '$features/staff/PlacesTab.svelte';
import SuggestionsList from '$features/staff/SuggestionsList.svelte';
import SuggestionQueue from '$features/suggestions/SuggestionQueue.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { Loaded } from '$lib/api/loaded.svelte.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { PendingImage, QueueItem } from '$lib/api/types.ts';
import { RequireRole } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { setUrlParam, urlTab } from '$lib/url/params.svelte.ts';
import { Button, EmptyState, PageHeader, Select, Tabs } from '$ui';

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
const waiting = [suggestions, images];
$effect(() => {
	void communityId;
	const allowed = hasRole(me.principal, 'MODERATOR');
	// Clear the lists first: old rows must not stay on screen (and selectable) under a new filter.
	untrack(() => {
		for (const list of waiting) {
			list.reset();
			if (allowed) list.reload();
		}
	});
});
// No count until both lists have loaded: "Nothing is waiting" before that would be a guess.
const queueLine = $derived.by(() => {
	if (waiting.some((l) => l.loading || l.error)) return undefined;
	if (waiting.every((l) => l.items.length === 0)) return 'Nothing is waiting';
	const count = (list: { items: unknown[]; hasMore: boolean }) =>
		`${list.items.length}${list.hasMore ? '+' : ''}`;
	return `${count(suggestions)} suggestions · ${count(images)} photos waiting`;
});
</script>

<PageHeader title="Review queue" subtitle={queueLine}>
	{#snippet actions()}
		{#if hasRole(me.principal, 'ADMIN')}<Button size="sm" variant="secondary" href="/admin">Admin</Button>{/if}
	{/snippet}
</PageHeader>

<RequireRole role="MODERATOR" action="moderate" denied={{ title: 'Moderators only', body: 'An admin can make you a moderator.' }}>
	{#if communities.error}
		<EmptyState title="Couldn't load communities" body="The community picker needs them.">
			<Button onclick={() => communities.reload()}>Retry</Button>
		</EmptyState>
	{/if}
	<div class="mb-3">
		<Select bind:value={() => communityId ?? '', (v) => setUrlParam('communityId', v)} options={(communities.value ?? []).map((c) => ({ value: c.id, label: c.name }))} placeholder="All communities" aria-label="Community" />
	</div>
	<Tabs
		tabs={[
			{ key: 'suggestions', label: 'Suggestions', count: suggestions.hasMore ? undefined : suggestions.items.length },
			{ key: 'images', label: 'Photos', count: images.hasMore ? undefined : images.items.length },
			{ key: 'places', label: 'Places' },
			{ key: 'activity', label: 'Activity' },
			{ key: 'record', label: 'All suggestions' },
		]}
		bind:active={tabs.active}
	>
	{#if tabs.active === 'images'}<PhotoQueue list={images} />
	{:else if tabs.active === 'places'}<PlacesTab {communityId} {community} />
	{:else if tabs.active === 'activity'}<ActivityTab {communityId} />
	{:else if tabs.active === 'record'}<SuggestionsList {communityId} />
	{:else}<SuggestionQueue list={suggestions} onchanged={() => suggestions.reload()} />{/if}
	</Tabs>
</RequireRole>
