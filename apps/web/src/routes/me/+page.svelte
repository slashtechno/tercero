<script lang="ts">
import { roleInfo } from '@tercero/shared';
import { setFollowing } from '$features/communities/follow.ts';
import { inbox } from '$features/notifications/inbox.svelte.ts';
import NotificationList from '$features/notifications/NotificationList.svelte';
import PlaceCard from '$features/places/PlaceCard.svelte';
import SuggestionCard from '$features/suggestions/SuggestionCard.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import type { Community, Favorite } from '$lib/api/types.ts';
import { session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { Button, Card, EmptyState, PageHeader, Spinner, Tabs, toasts } from '$ui';

let tab = $state('favorites');
let favorites = $state<Favorite[] | null>(null);
let suggestions = $state<Awaited<ReturnType<typeof loadSuggestions>> | null>(null);
let communities = $state<Community[]>([]);

const loadSuggestions = () => unwrap(api.me.suggestions.$get());
const followed = $derived(communities.filter((c) => me.follows.has(c.id)));

$effect(() => {
	if (!session.signedIn) return;
	unwrap(api.me.favorites.$get()).then((f) => (favorites = f));
	loadSuggestions().then((s) => (suggestions = s));
	unwrap(api.public.communities.$get()).then((c) => (communities = c));
});

async function withdraw(id: string) {
	await unwrap(api.me.suggestions[':id'].withdraw.$post({ param: { id } }));
	suggestions = await loadSuggestions();
}
async function setEmail(on: boolean) {
	await unwrap(api.me.$patch({ json: { emailNotifications: on } }));
	await me.refresh();
	toasts.push('success', on ? 'Emails on' : 'Emails off');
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
		<Button href="/sign-in">Sign in</Button>
	</EmptyState>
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
		{#if !favorites}<Spinner />
		{:else if favorites.length === 0}<EmptyState title="Nothing saved yet" />
		{:else}<div class="grid gap-3">{#each favorites as f (f.place.id)}<PlaceCard place={f.place} href="/c/{f.place.community.slug}/p/{f.place.slug}" />{/each}</div>{/if}
	{:else if tab === 'suggestions'}
		{#if !suggestions}<Spinner />
		{:else if suggestions.length === 0}<EmptyState title="No suggestions yet" body="Found a great spot? Add it from any community page." />
		{:else}
			<div class="grid gap-3">
				{#each suggestions as s (s.id)}
					<div>
						<SuggestionCard suggestion={s} />
						{#if s.status === 'PENDING'}<button type="button" class="mt-1 text-xs text-ink-muted underline" onclick={() => withdraw(s.id)}>Withdraw</button>{/if}
					</div>
				{/each}
			</div>
		{/if}
	{:else if tab === 'inbox'}
		<NotificationList />
	{:else}
		<section class="space-y-6">
			<label class="flex items-center justify-between gap-3 rounded-card border border-line bg-surface p-3 text-sm">
				<span><span class="font-medium">Email me</span> when my suggestions or photos are reviewed{#if !me.user?.email} <span class="text-ink-muted">(no email on your account)</span>{/if}</span>
				<input type="checkbox" class="size-5 accent-brand" checked={me.user?.emailNotifications ?? true} onchange={(e) => setEmail(e.currentTarget.checked)} />
			</label>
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
		</section>
	{/if}
{/if}
