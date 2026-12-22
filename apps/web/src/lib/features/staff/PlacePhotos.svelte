<script lang="ts">
// The published photos of one place. The first one is the cover: lists and shared links show it.

import PhotoCard from '$features/images/PhotoCard.svelte';
import type { StaffPlace } from '$lib/api/types.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { Badge, Button, confirmAction, EmptyState } from '$ui';
import { staffApi } from './api.ts';

let { place, onchanged }: { place: StaffPlace; onchanged: () => Promise<void> } = $props();
const busy = new Busy();

async function run(work: () => Promise<unknown>) {
	await busy.run(async () => {
		await work();
		await onchanged();
	});
}
const makeCover = (id: string) =>
	run(() => {
		const others = place.images.map((i) => i.id).filter((other) => other !== id);
		return staffApi.reorderImages(place.id, [id, ...others]);
	});
async function remove(id: string) {
	const yes = await confirmAction({
		title: 'Delete photo?',
		body: `It is removed from ${place.name} for good.`,
		action: 'Delete',
		tone: 'danger',
	});
	if (yes) await run(() => staffApi.deleteImage(id));
}
</script>

{#if place.images.length === 0}
	<EmptyState title="No photos" body="Approved photos appear here." />
{:else}
	<ul class="grid gap-3 sm:grid-cols-2">
		{#each place.images as photo, i (photo.id)}
			<li>
				<PhotoCard {photo}>
					{#snippet caption()}{#if i === 0}<Badge tone="brand">Cover</Badge>{/if}{/snippet}
					{#snippet actions()}
						{#if i > 0}<Button size="sm" variant="secondary" disabled={busy.now} onclick={() => makeCover(photo.id)}>Make cover</Button>{/if}
						<Button size="sm" variant="ghost" disabled={busy.now} onclick={() => remove(photo.id)}>Delete</Button>
					{/snippet}
				</PhotoCard>
			</li>
		{/each}
	</ul>
{/if}
