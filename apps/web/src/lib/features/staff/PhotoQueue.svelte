<script lang="ts">
// Photos waiting for a decision.
import { SvelteMap } from 'svelte/reactivity';
import PhotoCard from '$features/images/PhotoCard.svelte';
import type { Paged } from '$lib/api/paged.svelte.ts';
import type { PendingImage } from '$lib/api/types.ts';
import { Button, PagedList, toasts } from '$ui';
import { staffApi } from './api.ts';
import { waiting } from './waiting.svelte.ts';

let { list }: { list: Paged<PendingImage> } = $props();
// Photos being decided right now, and how. Several can be in flight at once.
const deciding = new SvelteMap<string, 'APPROVED' | 'REJECTED'>();

async function decide(id: string, status: 'APPROVED' | 'REJECTED') {
	deciding.set(id, status);
	try {
		await staffApi.moderateImage(id, status);
		toasts.push('success', status === 'APPROVED' ? 'Photo approved' : 'Photo rejected');
		list.items = list.items.filter((i) => i.id !== id);
		waiting.refresh();
	} finally {
		deciding.delete(id);
	}
}
</script>

<PagedList {list} class="grid gap-4" empty={{ title: 'All caught up', body: 'New photos appear here before they go public.' }} errorTitle="Couldn't load photos">
	{#snippet row(img)}
		<PhotoCard photo={img}>
			{#snippet caption()}{img.place.name} <span class="text-ink-muted">· {img.place.community.name}</span>{/snippet}
			{#snippet actions()}
				<Button size="sm" variant="secondary" loading={deciding.get(img.id) === 'REJECTED'} disabled={deciding.has(img.id)} onclick={() => decide(img.id, 'REJECTED')}>Reject</Button>
				<Button size="sm" loading={deciding.get(img.id) === 'APPROVED'} disabled={deciding.has(img.id)} onclick={() => decide(img.id, 'APPROVED')}>Approve</Button>
			{/snippet}
		</PhotoCard>
	{/snippet}
</PagedList>
