<script lang="ts">
// The published photos of one place. The first one is the cover: lists and shared links show it.
import PhotoCard from '$features/images/PhotoCard.svelte';
import type { StaffPlace } from '$lib/api/types.ts';
import { Badge, Button, EmptyState } from '$ui';
import { staffApi } from './api.ts';

let { place, onchanged }: { place: StaffPlace; onchanged: () => Promise<void> } = $props();
let busy = $state(false);

async function run(work: () => Promise<unknown>) {
	busy = true;
	try {
		await work();
		await onchanged();
	} finally {
		busy = false;
	}
}
const makeCover = (id: string) =>
	run(() => {
		const others = place.images.map((i) => i.id).filter((other) => other !== id);
		return staffApi.reorderImages(place.id, [id, ...others]);
	});
function remove(id: string) {
	if (confirm('Delete this photo? This cannot be undone.'))
		return run(() => staffApi.deleteImage(id));
}
</script>

{#if place.images.length === 0}
	<EmptyState title="No photos" body="Members add photos from the public page. Waiting ones are in the review queue." />
{:else}
	<ul class="grid gap-3 sm:grid-cols-2">
		{#each place.images as photo, i (photo.id)}
			<li>
				<PhotoCard {photo}>
					{#snippet caption()}{#if i === 0}<Badge tone="brand">Cover</Badge>{/if}{/snippet}
					{#snippet actions()}
						{#if i > 0}<Button size="sm" variant="secondary" disabled={busy} onclick={() => makeCover(photo.id)}>Make cover</Button>{/if}
						<Button size="sm" variant="ghost" disabled={busy} onclick={() => remove(photo.id)}>Delete</Button>
					{/snippet}
				</PhotoCard>
			</li>
		{/each}
	</ul>
{/if}
