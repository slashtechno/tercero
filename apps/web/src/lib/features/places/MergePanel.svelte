<script lang="ts">
// Staff: merge this place (a duplicate) into another place in the same community.

import { goto } from '$app/navigation';
import { staffApi } from '$features/staff/api.ts';
import { debounced } from '$lib/api/debounce.ts';
import type { PlaceSummary } from '$lib/api/types.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { Button, confirmAction, Input, toasts } from '$ui';

let { placeId, communityId, name }: { placeId: string; communityId: string; name: string } =
	$props();
let q = $state('');
let results = $state<PlaceSummary[]>([]);

const busy = new Busy();

// Debounced search; archived places are not valid targets and older responses are dropped.
$effect(() => {
	if (q.trim().length < 2) {
		results = [];
		return;
	}
	return debounced(
		() => q.trim(),
		async (query) => {
			const p = await staffApi.places({ communityId, q: query });
			if (query === q.trim())
				results = p.items.filter((r) => r.id !== placeId && r.status !== 'ARCHIVED');
		},
	);
});

async function merge(target: PlaceSummary) {
	const yes = await confirmAction({
		title: `Merge ${name} into ${target.name}?`,
		body: `${target.name} keeps the photos and saves of both. ${name} is archived and its link opens ${target.name}. You can't undo this.`,
		action: 'Merge',
		tone: 'danger',
	});
	if (!yes) return;
	await busy.run(async () => {
		await staffApi.merge(placeId, target.id);
		toasts.push('success', 'Merged');
		await goto(`/staff/places/${target.id}`);
	});
}
</script>

<div class="space-y-2">
	<p class="text-sm text-ink-muted">Is this place listed twice? Find the one to keep.</p>
	<Input type="search" placeholder="Search this city" aria-label="Search places to keep" bind:value={q} />
	{#each results as r (r.id)}
		<div class="flex items-center justify-between rounded-control border border-line bg-surface px-3 py-2 text-sm">
			<span class="truncate">{r.name} <span class="text-ink-muted">· {r.address || r.category.name}</span></span>
			<Button size="sm" variant="secondary" disabled={busy.now} onclick={() => merge(r)}>Merge into</Button>
		</div>
	{/each}
</div>
