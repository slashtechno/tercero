<script lang="ts">
type Img = { id: string; url: string; alt: string; width: number; height: number };
let { images }: { images: Img[] } = $props();
</script>

{#if images.length}
	<div class="-mx-4 flex snap-x gap-2 overflow-x-auto px-4">
		{#each images as img (img.id)}
			<img src={img.url} alt={img.alt} width={img.width} height={img.height} class="h-56 w-auto shrink-0 snap-start rounded-card object-cover" loading="lazy" />
		{/each}
	</div>
{:else}
	<div class="flex h-40 items-center justify-center rounded-card bg-surface-muted text-sm text-ink-muted">No photos yet</div>
{/if}
