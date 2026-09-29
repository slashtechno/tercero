<script lang="ts">
import type { Snippet } from 'svelte';

let { title, body, children }: { title: string; body?: string; children?: Snippet } = $props();
</script>

<div class="rounded-card border border-dashed border-line p-8 text-center">
	<p class="font-medium">{title}</p>
	{#if body}<p class="mt-1 text-sm text-ink-muted">{body}</p>{/if}
	{#if children}<div class="mt-4">{@render children()}</div>{/if}
</div>
