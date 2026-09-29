<script lang="ts">
import { staffCommunityIds } from '@tercero/authz';
import { api, unwrap } from '$lib/api/client.ts';
import type { Community } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { Card, EmptyState, PageHeader, Spinner } from '$ui';

let communities = $state<Community[] | null>(null);
$effect(() => {
	unwrap(api.public.communities.$get()).then((c) => (communities = c));
});
const mine = $derived.by(() => {
	const p = me.principal;
	if (!communities || !p) return [];
	return p.globalRole === 'ADMIN'
		? communities
		: communities.filter((c) => staffCommunityIds(p).includes(c.id));
});
</script>

<PageHeader title="Staff" subtitle="Review queues for communities you moderate" />

{#if !communities || me.loading}<Spinner />
{:else if mine.length === 0}<EmptyState title="No moderator roles" body="A community admin can add you from their members page." />
{:else}
	<div class="grid gap-3">
		{#each mine as c (c.id)}<Card href="/staff/{c.id}"><p class="font-medium">{c.name}</p><p class="text-sm text-ink-muted">{c._count.places} places</p></Card>{/each}
	</div>
	{#if me.principal?.globalRole === 'ADMIN'}<a href="/admin" class="mt-6 block text-sm text-brand underline">Global admin →</a>{/if}
{/if}
