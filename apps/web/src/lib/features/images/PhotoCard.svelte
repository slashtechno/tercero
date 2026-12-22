<script lang="ts">
// A photo on a staff screen: the whole picture, a caption, and what can be done with it.
import type { Snippet } from 'svelte';
import { Card, SafeImage } from '$ui';

let {
	photo,
	caption,
	actions,
}: { photo: { url: string; alt: string }; caption?: Snippet; actions: Snippet } = $props();
let broken = $state(false);
</script>

<Card padding="p-0" class="overflow-hidden">
	{#if broken}<p class="flex h-44 items-center justify-center bg-surface-muted text-sm text-ink-muted">This photo cannot be loaded</p>
	{:else}<SafeImage src={photo.url} alt={photo.alt} loading="lazy" class="h-64 w-full bg-surface-muted object-contain" onfail={() => (broken = true)} />{/if}
	<div class="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
		<p class="min-w-0 truncate">{@render caption?.()}</p>
		<div class="flex gap-2">{@render actions()}</div>
	</div>
</Card>
