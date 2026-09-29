<script lang="ts">
// Label + control + error, so every form looks the same and errors are never forgotten.
import type { Snippet } from 'svelte';

let {
	label,
	error,
	hint,
	children,
}: { label: string; error?: string; hint?: string; children: Snippet } = $props();
</script>

<label class="block">
	<span class="mb-1 block text-sm font-medium text-ink">{label}</span>
	{@render children()}
	{#if error}<span class="mt-1 block text-xs text-danger">{error}</span>
	{:else if hint}<span class="mt-1 block text-xs text-ink-muted">{hint}</span>{/if}
</label>
