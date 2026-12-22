<script lang="ts">
import { brand, roleInfo } from '@tercero/shared';
import { untrack } from 'svelte';
import { page } from '$app/state';
import { setFollowing } from '$features/communities/follow.ts';
import { inbox } from '$features/notifications/inbox.svelte.ts';
import NotificationList from '$features/notifications/NotificationList.svelte';
import PlaceCard from '$features/places/PlaceCard.svelte';
import Appearance from '$features/profile/Appearance.svelte';
import DeleteAccount from '$features/profile/DeleteAccount.svelte';
import InstallApp from '$features/profile/InstallApp.svelte';
import ProfileSettings from '$features/profile/ProfileSettings.svelte';
import SignInAccount from '$features/profile/SignInAccount.svelte';
import SuggestionCard from '$features/suggestions/SuggestionCard.svelte';
import { api, errorMessage, unwrap } from '$lib/api/client.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { Community, Favorite, Suggestion } from '$lib/api/types.ts';
import { session, signInHref } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { urlTab } from '$lib/url/params.svelte.ts';
import { Avatar, Button, EmptyState, List, Loading, PagedList, PageHeader, Tabs } from '$ui';

const name = $derived(me.user?.displayName ?? session.displayName ?? 'You');
const tabs = urlTab('favorites');
const tab = $derived(tabs.active);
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
		.catch((err) => (loadError = errorMessage(err, 'Could not load')));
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

<PageHeader title={name} subtitle={me.principal && me.principal.role !== 'MEMBER' ? roleInfo[me.principal.role].label : undefined}>
	{#snippet lead()}<Avatar {name} class="size-14 text-xl" />{/snippet}
	{#snippet actions()}{#if session.signedIn}<Button variant="secondary" size="sm" onclick={() => session.signOut()}>Sign out</Button>{/if}{/snippet}
</PageHeader>

{#if session.status === 'loading'}
	<Loading />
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
			{ key: 'suggestions', label: 'Suggested' },
			{ key: 'inbox', label: 'Inbox', count: inbox.unread || undefined },
			{ key: 'settings', label: 'Settings' },
		]}
		bind:active={tabs.active}
	>
	{#if tab === 'favorites'}
		<PagedList list={favorites} key={(f) => f.place.id} empty={{ title: 'Nothing saved yet', body: 'Tap Save on a place to keep it here.' }}>
			{#snippet row(f)}<PlaceCard place={f.place} href="/c/{f.place.community.slug}/p/{f.place.slug}" />{/snippet}
			{#snippet emptyAction()}<Button href="/explore" variant="secondary">Find places</Button>{/snippet}
		</PagedList>
	{:else if tab === 'suggestions'}
		<PagedList list={suggestions} divided empty={{ title: 'No suggestions yet', body: 'Know a place that is missing, or a fact that is wrong? Add or correct it from any place page.' }}>
			{#snippet row(s)}
				<SuggestionCard suggestion={s} />
				{#if s.reviewNote}<p class="px-3 pb-3 text-sm text-ink-muted">Moderator: “{s.reviewNote}”</p>{/if}
				{#if s.status === 'PENDING'}<div class="px-3 pb-3"><Button size="sm" variant="ghost" loading={withdrawing === s.id} onclick={() => withdraw(s.id)}>Withdraw</Button></div>{/if}
			{/snippet}
		</PagedList>
	{:else if tab === 'inbox'}
		<NotificationList />
	{:else}
		<section class="space-y-8">
			{#if me.user}<ProfileSettings />{:else}<Loading shape="form" rows={3} />{/if}
			<SignInAccount />
			<InstallApp />
			<Appearance />
			<div>
				<h2 class="mb-2 font-medium">Communities you follow</h2>
				{#if followed.length === 0}<p class="text-sm text-ink-muted">None yet. Tap Follow on a community page.</p>{/if}
				<List>
					{#each followed as c (c.id)}
						<li class="flex min-h-14 items-center justify-between gap-2 px-3">
							<a href="/c/{c.slug}" class="min-w-0 flex-1 truncate font-medium">{c.name}</a>
							<Button size="sm" variant="ghost" onclick={() => setFollowing(c.id, false)}>Unfollow</Button>
						</li>
					{/each}
				</List>
			</div>
			{#if me.user}<DeleteAccount />{/if}
		</section>
	{/if}
	</Tabs>
{/if}

<p class="mt-8 text-center text-sm"><a href="/welcome" class="text-ink-muted hover:text-ink hover:underline">About {brand.name}</a></p>
