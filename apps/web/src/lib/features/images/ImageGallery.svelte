<script lang="ts">
import { SafeImage, ScrollRow } from '$ui';
import Lightbox from './Lightbox.svelte';

type Img = { id: string; url: string; alt: string; width: number; height: number };
let { images: all }: { images: Img[] } = $props();
// Photos that fail to load (storage down) are dropped, so the page shows no broken-image icons.
let broken = $state<string[]>([]);
const images = $derived(all.filter((i) => !broken.includes(i.id)));
// The open photo is kept by id: a photo that fails to load shifts every position after it.
let openId = $state<string | null>(null);
</script>

{#if images.length}
	<ScrollRow bleed>
	<div class="flex gap-2">
		{#each images as img, i (img.id)}
			<button type="button" class="shrink-0" aria-label="View photo {i + 1}" onclick={() => (openId = img.id)}>
				<SafeImage src={img.url} alt={img.alt} width={img.width} height={img.height} class="h-56 w-auto rounded-card object-cover" loading="lazy" onfail={() => (broken = [...broken, img.id])} />
			</button>
		{/each}
	</div>
	</ScrollRow>
	<Lightbox {images} bind:openId />
{/if}
