<script lang="ts">
import { Icon } from '$ui';
import Lightbox from './Lightbox.svelte';

type Img = { id: string; url: string; alt: string; width: number; height: number };
let { images }: { images: Img[] } = $props();
let open = $state<number | null>(null);
</script>

{#if images.length}
	<div class="-mx-4 flex snap-x gap-2 overflow-x-auto px-4">
		{#each images as img, i (img.id)}
			<button type="button" class="shrink-0 snap-start" aria-label="View photo {i + 1}" onclick={() => (open = i)}>
				<img src={img.url} alt={img.alt} width={img.width} height={img.height} class="h-56 w-auto rounded-card object-cover" loading="lazy" />
			</button>
		{/each}
	</div>
	<Lightbox {images} bind:index={open} />
{:else}
	<p class="flex items-center gap-2 text-sm text-ink-muted"><Icon name="camera" />No photos yet</p>
{/if}
