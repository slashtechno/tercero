<script lang="ts">
import { roleInfo } from '@tercero/shared';
import { untrack } from 'svelte';
import { page } from '$app/state';
import { setFollowing } from '$features/communities/follow.ts';
import { inbox } from '$features/notifications/inbox.svelte.ts';
import NotificationList from '$features/notifications/NotificationList.svelte';
import PlaceCard from '$features/places/PlaceCard.svelte';
import DeleteAccount from '$features/profile/DeleteAccount.svelte';
import ProfileSettings from '$features/profile/ProfileSettings.svelte';
import SuggestionCard from '$features/suggestions/SuggestionCard.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { Community, Favorite, Suggestion } from '$lib/api/types.ts';
import { session, signInHref } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { Button, Card, EmptyState, LoadMore, PageHeader, Spinner, Tabs } from '$ui';

let tab = $state('favorites');
const favorites = new Paged<Favorite>((cursor) =>
	unwrap(api.me.favorites.$get({ query: { cursor } })),
);
const suggestions = new Paged<Suggestion>((cursor) =>
	unwrap(api.me.suggestions.$get({ query: { cursor } })),
);
let communities = $state<Community[]>([]);
let loadError = $state<string | null>(null);
let withdrawing = $state<string | null>(null);

const followed = $derived(communities.filter((c) => me.follows.has(c.id)));

function load() {
	loadError = null;
	favorites.reload();
	suggestions.reload();
	unwrap(api.public.communities.$get())
		.then((c) => (communities = c))
		.catch((err) => (loadError = err instanceof Error ? err.message : 'Could not load'));
}
// Signing out (or switching accounts) must not leave the previous user's lists on screen.
$effect(() => {
	const signedIn = session.signedIn;
	untrack(() => {
		favorites.reset();
		suggestions.reset();
		if (signedIn) load();
	});
});

async function withdraw(id: string) {
	if (!confirm('Withdraw this suggestion? Moderators will no longer see it.')) return;
	withdrawing = id;
	try {
		await unwrap(api.me.suggestions[':id'].withdraw.$post({ param: { id } }));
		await suggestions.reload();
	} finally {
		withdrawing = null;
	}
}
</script>

<PageHeader title={me.user?.displayName ?? session.displayName ?? 'You'} subtitle={me.principal && me.principal.role !== 'MEMBER' ? roleInfo[me.principal.role].label : undefined}>
	{#snippet actions()}
		{#if session.signedIn}<Button variant="secondary" size="sm" onclick={() => session.signOut()}>Sign out</Button>{/if}
	{/snippet}
</PageHeader>

{#if session.status === 'loading'}
	<Spinner />
{:else if !session.signedIn}
	<EmptyState title="You're not signed in" body="Sign in to save places and suggest updates.">
		<Button href={signInHref(page.url)}>Sign in</Button>
	</EmptyState>
{:else if loadError || favorites.error || suggestions.error}
	<EmptyState title="Couldn't load your things" body={loadError ?? favorites.error?.message ?? suggestions.error?.message}><Button onclick={load}>Retry</Button></EmptyState>
{:else}
	<Tabs
		tabs={[
			{ key: 'favorites', label: 'Saved' },
			{ key: 'suggestions', label: 'Mine' },
			{ key: 'inbox', label: 'Inbox', count: inbox.unread || undefined },
			{ key: 'settings', label: 'Settings' },
		]}
		bind:active={tab}
	/>
	{#if tab === 'favorites'}
		{#if favorites.loading && favorites.items.length === 0}<Spinner />
		{:else if favorites.items.length === 0}<EmptyState title="Nothing saved yet" />
		{:else}
			<div class="grid gap-3">{#each favorites.items as f (f.place.id)}<PlaceCard place={f.place} href="/c/{f.place.community.slug}/p/{f.place.slug}" />{/each}</div>
			<LoadMore hasMore={favorites.hasMore} busy={favorites.busy} onclick={() => favorites.more()} />
		{/if}
	{:else if tab === 'suggestions'}
		{#if suggestions.loading && suggestions.items.length === 0}<Spinner />
		{:else if suggestions.items.length === 0}<EmptyState title="No suggestions yet" body="Found a great spot? Add it from any community page." />
		{:else}
			<div class="grid gap-3">
				{#each suggestions.items as s (s.id)}
					<div>
						<SuggestionCard suggestion={s} />
						{#if s.status === 'PENDING'}<Button size="sm" variant="ghost" class="mt-1" loading={withdrawing === s.id} onclick={() => withdraw(s.id)}>Withdraw</Button>{/if}
					</div>
				{/each}
			</div>
			<LoadMore hasMore={suggestions.hasMore} busy={suggestions.busy} onclick={() => suggestions.more()} />
		{/if}
	{:else if tab === 'inbox'}
		<NotificationList />
	{:else}
		<section class="space-y-8">
			{#if me.user}<ProfileSettings />{:else}<Spinner />{/if}
			<div>
				<h2 class="mb-2 font-medium">Communities you follow</h2>
				{#if followed.length === 0}<p class="text-sm text-ink-muted">None yet. Tap Follow on a community page.</p>{/if}
				<div class="grid gap-2">
					{#each followed as c (c.id)}
						<Card class="flex items-center justify-between p-3">
							<a href="/c/{c.slug}" class="font-medium">{c.name}</a>
							<Button size="sm" variant="ghost" onclick={() => setFollowing(c.id, false)}>Unfollow</Button>
						</Card>
					{/each}
				</div>
			</div>
			{#if me.user}<DeleteAccount />{/if}
		</section>
	{/if}
{/if}
