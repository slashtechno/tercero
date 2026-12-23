<script lang="ts">
import { categoryOf } from '@tercero/shared';
// Staff: merge this place (a duplicate) into another place in the same city.

import { goto } from '$app/navigation';
import { staffApi } from '$features/staff/api.ts';
import { debouncedReload, Paged } from '$lib/api/paged.svelte.ts';
import type { PlaceSummary } from '$lib/api/types.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { Button, confirmAction, Input, ListRow, PagedList, toasts } from '$ui';

let { placeId, communityId, name }: { placeId: string; communityId: string; name: string } =
	$props();
let q = $state('');
const busy = new Busy();
// Removed places are not valid targets.
const found = new Paged<PlaceSummary>(async (cursor) => {
	const page = await staffApi.places({ communityId, q: q.trim() }, cursor);
	const items = page.items.filter((p) => p.id !== placeId && p.status !== 'REMOVED');
	return { ...page, items };
});
const typed = $derived(q.trim().length > 1);
$effect(() => {
	if (typed) return debouncedReload(found, () => q.trim());
	found.reset();
});

async function merge(target: PlaceSummary) {
	const yes = await confirmAction({
		title: `Merge ${name} into ${target.name}?`,
		body: `${target.name} keeps the photos and saves of both. ${name} is removed and its link opens ${target.name}. You can't undo this.`,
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
	<Input type="search" placeholder="Search places in this city" aria-label="Search places to keep" bind:value={q} />
	{#if typed}
		<PagedList list={found} divided empty={{ title: 'No places match', body: 'Try another name.' }}>
			{#snippet row(p)}
				<ListRow title={p.name} detail={p.address || categoryOf(p.categorySlug).name}>
					{#snippet end()}<Button size="sm" variant="secondary" disabled={busy.now} onclick={() => merge(p)}>Merge into</Button>{/snippet}
				</ListRow>
			{/snippet}
		</PagedList>
	{/if}
</div>
