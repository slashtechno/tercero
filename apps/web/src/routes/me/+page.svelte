<script lang="ts">
import PlaceCard from '$features/places/PlaceCard.svelte';
import SuggestionCard from '$features/suggestions/SuggestionCard.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import type { Favorite } from '$lib/api/types.ts';
import { session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { Button, EmptyState, PageHeader, Spinner, Tabs } from '$ui';

let tab = $state('favorites');
let favorites = $state<Favorite[] | null>(null);
let suggestions = $state<Awaited<ReturnType<typeof loadSuggestions>> | null>(null);

const loadSuggestions = () => unwrap(api.me.suggestions.$get());

$effect(() => {
	if (!session.signedIn) return;
	unwrap(api.me.favorites.$get()).then((f) => (favorites = f));
	loadSuggestions().then((s) => (suggestions = s));
});

async function withdraw(id: string) {
	await unwrap(api.me.suggestions[':id'].withdraw.$post({ param: { id } }));
	suggestions = await loadSuggestions();
}
</script>

<PageHeader title={session.displayName ?? 'You'} subtitle={me.principal ? `Trust score ${me.principal ? '' : ''}` : undefined}>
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
	<Tabs tabs={[{ key: 'favorites', label: 'Saved' }, { key: 'suggestions', label: 'My suggestions' }]} bind:active={tab} />
	{#if tab === 'favorites'}
		{#if !favorites}<Spinner />
		{:else if favorites.length === 0}<EmptyState title="Nothing saved yet" />
		{:else}<div class="grid gap-3">{#each favorites as f (f.place.id)}<PlaceCard place={f.place} href="/c/{f.place.community.slug}/p/{f.place.slug}" />{/each}</div>{/if}
	{:else if !suggestions}<Spinner />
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
{/if}
