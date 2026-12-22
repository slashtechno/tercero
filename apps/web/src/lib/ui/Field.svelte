<script lang="ts">
// Label + control + error, so every form looks the same and errors are never forgotten.
// `group` renders a <div> for controls a <label> would break (a map forwards every tap to its first button).
import type { Snippet } from 'svelte';

let {
	label,
	error,
	hint,
	group = false,
	children,
}: { label: string; error?: string; hint?: string; group?: boolean; children: Snippet } = $props();
</script>

<svelte:element this={group ? 'div' : 'label'} role={group ? 'group' : undefined} aria-label={group ? label : undefined} class="block">
	<span class="mb-1 block text-sm font-medium text-ink">{label}</span>
	{@render children()}
	{#if error}<span class="mt-1 block text-xs text-danger-ink">{error}</span>
	{:else if hint}<span class="mt-1 block text-xs text-ink-muted">{hint}</span>{/if}
</svelte:element>
