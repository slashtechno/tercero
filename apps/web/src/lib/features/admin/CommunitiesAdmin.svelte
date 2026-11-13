<script lang="ts">
import type { CommunityInput } from '@tercero/shared';
import { api, unwrap } from '$lib/api/client.ts';
import type { Community } from '$lib/api/types.ts';
import { Button, toasts } from '$ui';
import CommunityForm from './CommunityForm.svelte';

let { communities, onchanged }: { communities: Community[]; onchanged: () => void } = $props();
let editing = $state<string | null>(null);
let creating = $state(false);

async function create(input: CommunityInput) {
	await unwrap(api.admin.communities.$post({ json: input }));
	toasts.push('success', 'Community created');
	creating = false;
	onchanged();
}
async function update(id: string, input: CommunityInput) {
	await unwrap(api.admin.communities[':id'].$patch({ param: { id }, json: input }));
	toasts.push('success', 'Saved');
	editing = null;
	onchanged();
}
async function remove(id: string) {
	if (!confirm('Delete this community? Only possible when it has no places.')) return;
	await unwrap(api.admin.communities[':id'].$delete({ param: { id } }));
	toasts.push('success', 'Community deleted');
	onchanged();
}
const toInput = (c: Community): CommunityInput => ({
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
		<div class="rounded-card border border-line bg-surface p-4"><CommunityForm submitLabel="Create community" onsubmit={create} oncancel={() => (creating = false)} /></div>
	{:else}
		<Button size="sm" onclick={() => (creating = true)}>New community</Button>
	{/if}
</div>
<ul class="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
	{#each communities as c (c.id)}
		<li class="p-3 text-sm">
			<div class="flex items-center justify-between gap-2">
				<span class="min-w-0"><span class="block truncate font-medium">{c.name}</span><span class="block text-ink-muted">{c._count.places} places · {c.timezone}</span></span>
				<div class="flex gap-2">
					<Button size="sm" variant="secondary" onclick={() => (editing = editing === c.id ? null : c.id)}>Edit</Button>
					<Button size="sm" variant="ghost" onclick={() => remove(c.id)} disabled={c._count.places > 0}>Delete</Button>
				</div>
			</div>
			{#if editing === c.id}
				<div class="mt-3"><CommunityForm initial={toInput(c)} submitLabel="Save" onsubmit={(input) => update(c.id, input)} oncancel={() => (editing = null)} /></div>
			{/if}
		</li>
	{/each}
</ul>
