<script lang="ts">
// The published photos of one place. The first one is the cover: lists and shared links show it.

import { deletePhoto } from '$features/images/delete-photo.ts';
import PhotoCard from '$features/images/PhotoCard.svelte';
import type { StaffPlace } from '$lib/api/types.ts';
import { Busy } from '$lib/forms/busy.svelte.ts';
import { Badge, Button, EmptyState } from '$ui';
import { staffApi } from './api.ts';

let { place, onchanged }: { place: StaffPlace; onchanged: () => Promise<void> } = $props();
const busy = new Busy();

const makeCover = (id: string) =>
	busy.run(async () => {
		const others = place.images.map((i) => i.id).filter((other) => other !== id);
		await staffApi.reorderImages(place.id, [id, ...others]);
		await onchanged();
	});
const remove = (id: string) =>
	busy.run(async () => {
		if (await deletePhoto(id, place.name)) await onchanged();
	});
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
