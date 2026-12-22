<script lang="ts">
import { roleInfo } from '@tercero/shared';
import { untrack } from 'svelte';
import ChangeCard from '$features/changes/ChangeCard.svelte';
import { setFollowing } from '$features/communities/follow.ts';
import { inbox } from '$features/notifications/inbox.svelte.ts';
import NotificationList from '$features/notifications/NotificationList.svelte';
import { placeHref } from '$features/places/href.ts';
import Appearance from '$features/profile/Appearance.svelte';
import DeleteAccount from '$features/profile/DeleteAccount.svelte';
import InstallApp from '$features/profile/InstallApp.svelte';
import ProfileSettings from '$features/profile/ProfileSettings.svelte';
import SignInAccount from '$features/profile/SignInAccount.svelte';
import SuggestionCard from '$features/suggestions/SuggestionCard.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { Loaded } from '$lib/api/loaded.svelte.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { Contribution } from '$lib/api/types.ts';
import { SignInGate, session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { urlTab } from '$lib/url/params.svelte.ts';
import {
	Avatar,
	Button,
	confirmAction,
	List,
	LoadedView,
	Loading,
	PagedList,
	PageHeader,
	Tabs,
} from '$ui';

const name = $derived(me.user?.displayName ?? session.displayName ?? 'You');
const tabs = urlTab('contributions');
const tab = $derived(tabs.active);
const contributions = new Paged<Contribution>((cursor) =>
	unwrap(api.me.contributions.$get({ query: { cursor } })),
);
const communities = new Loaded(() => unwrap(api.public.communities.$get()));
let withdrawing = $state<string | null>(null);

// Signing out (or switching accounts) must not leave the previous user's lists on screen.
$effect(() => {
	const signedIn = session.signedIn;
	untrack(() => {
		contributions.reset();
		if (!signedIn) return;
		contributions.reload();
		communities.reload();
	});
});

async function withdraw(id: string) {
	const yes = await confirmAction({
		title: 'Withdraw this suggestion?',
		body: 'Moderators will no longer see it.',
		action: 'Withdraw',
	});
	if (!yes) return;
	withdrawing = id;
	try {
		await unwrap(api.me.suggestions[':id'].withdraw.$post({ param: { id } }));
		await contributions.reload();
	} finally {
		withdrawing = null;
	}
}
</script>

<Seo title={pageTitle('You')} noindex />

<PageHeader title={name} subtitle={me.principal && me.principal.role !== 'MEMBER' ? roleInfo[me.principal.role].label : undefined}>
	{#snippet lead()}{#if session.signedIn}<Avatar {name} class="size-14 text-xl" />{/if}{/snippet}
	{#snippet actions()}{#if session.signedIn}<Button variant="secondary" size="sm" onclick={() => session.signOut()}>Sign out</Button>{/if}{/snippet}
</PageHeader>

{#if session.status === 'loading'}
	<Loading />
{:else if !session.signedIn}
	<SignInGate reason="account" />
	<section class="space-y-8">
		<Appearance />
		<InstallApp />
	</section>
{:else}
	<Tabs
		tabs={[
			{ key: 'contributions', label: 'Contributions' },
			{ key: 'inbox', label: 'Inbox', count: inbox.unread || undefined },
			{ key: 'settings', label: 'Settings' },
		]}
		bind:active={tabs.active}
	>
	{#if tab === 'contributions'}
		<PagedList list={contributions} divided empty={{ title: 'Nothing here yet', body: 'Add a missing place, or correct one from its page.' }}>
			{#snippet row(item)}
				{#if item.kind === 'CHANGE'}
					<ChangeCard change={item.change} />
				{:else}
					{@const s = item.suggestion}
					<SuggestionCard suggestion={s} href={s.place ? placeHref({ slug: s.place.slug, community: s.community }) : undefined}>
						{#snippet end()}{#if s.status === 'PENDING'}<Button size="sm" variant="ghost" loading={withdrawing === s.id} onclick={() => withdraw(s.id)}>Withdraw</Button>{/if}{/snippet}
					</SuggestionCard>
					{#if s.reviewNote}<p class="px-3 pb-3 text-sm text-ink-muted">Moderator: “{s.reviewNote}”</p>{/if}
				{/if}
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
				<h2 class="mb-2 font-medium">Cities you follow</h2>
				<LoadedView of={communities} errorTitle="Couldn't load your cities">
					{#snippet children(all)}
						{@const followed = all.filter((c) => me.follows.has(c.id))}
						{#if followed.length}
							<List>
								{#each followed as c (c.id)}
									<li class="flex min-h-14 items-center justify-between gap-2 px-3">
										<a href="/c/{c.slug}" class="min-w-0 flex-1 truncate font-medium">{c.name}</a>
										<Button size="sm" variant="ghost" onclick={() => setFollowing(c.id, false)}>Unfollow</Button>
									</li>
								{/each}
							</List>
						{:else}<p class="text-sm text-ink-muted">None yet. Tap Follow on a city's page.</p>{/if}
					{/snippet}
				</LoadedView>
			</div>
			{#if me.user}<DeleteAccount />{/if}
		</section>
	{/if}
	</Tabs>
{/if}
