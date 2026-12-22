<script lang="ts">
import type { CommunityInput } from '@tercero/shared';
import { api, unwrap } from '$lib/api/client.ts';
import { Loaded } from '$lib/api/loaded.svelte.ts';
import type { AdminCommunity } from '$lib/api/types.ts';
import { plural } from '$lib/format/text.ts';
import { Button, Card, List, LoadedView, TextLink, toasts } from '$ui';
import CommunityForm from './CommunityForm.svelte';

// Admin → Communities: the state of each one, with links to its places and its queue.
const communities = new Loaded(() => unwrap(api.admin.communities.$get()));
$effect(() => {
	communities.reload();
});
let editing = $state<string | null>(null);
let creating = $state(false);

async function create(input: CommunityInput) {
	await unwrap(api.admin.communities.$post({ json: input }));
	toasts.push('success', 'Community created');
	creating = false;
	await communities.reload();
}
async function update(id: string, input: CommunityInput) {
	await unwrap(api.admin.communities[':id'].$patch({ param: { id }, json: input }));
	toasts.push('success', 'Saved');
	editing = null;
	await communities.reload();
}
async function remove(id: string) {
	if (!confirm('Delete this community? Only possible when it has no places.')) return;
	await unwrap(api.admin.communities[':id'].$delete({ param: { id } }));
	toasts.push('success', 'Community deleted');
	await communities.reload();
}
const toInput = (c: AdminCommunity): CommunityInput => ({
	slug: c.slug,
	name: c.name,
	description: c.description,
	center: { lat: c.lat, lng: c.lng },
	radiusKm: c.radiusKm,
	timezone: c.timezone,
});
</script>

<div class="mb-4">
	{#if creating}
		<Card><CommunityForm submitLabel="Create community" onsubmit={create} oncancel={() => (creating = false)} /></Card>
	{:else}
		<Button size="sm" onclick={() => (creating = true)}>New community</Button>
	{/if}
</div>
<LoadedView of={communities} errorTitle="Couldn't load communities">
{#snippet children(list)}
<List>
	{#each list as c (c.id)}
		<li class="p-3 text-sm">
			<div class="flex items-center justify-between gap-2">
				<div class="min-w-0">
					<p class="truncate font-medium"><TextLink href="/c/{c.slug}">{c.name}</TextLink></p>
					<p class="text-ink-muted">
						<TextLink href="/staff?tab=places&communityId={c.id}">{plural(c._count.places, 'place')}</TextLink>{c.unpublished ? ` (${c.unpublished} closed or archived)` : ''} · {plural(c._count.followers, 'follower')}{#if c._count.suggestions}{' · '}<TextLink href="/staff?communityId={c.id}">{plural(c._count.suggestions, 'suggestion')} waiting</TextLink>{/if}
					</p>
				</div>
				<div class="flex shrink-0 gap-2">
					<Button size="sm" variant="secondary" onclick={() => (editing = editing === c.id ? null : c.id)}>Edit</Button>
					<Button size="sm" variant="ghost" onclick={() => remove(c.id)} disabled={c._count.places > 0}>Delete</Button>
				</div>
			</div>
			{#if editing === c.id}
				<div class="mt-3"><CommunityForm initial={toInput(c)} submitLabel="Save" onsubmit={(input) => update(c.id, input)} oncancel={() => (editing = null)} /></div>
			{/if}
		</li>
	{/each}
</List>
{/snippet}
</LoadedView>
