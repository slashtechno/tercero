<script lang="ts">
import type { Snippet } from 'svelte';

let {
	children,
	class: cls = '',
	href,
	padding = 'p-4',
}: { children: Snippet; class?: string; href?: string; padding?: string } = $props();
// min-w-0 lets a card shrink inside grid/flex lists instead of widening them to its content.
const base = 'block min-w-0 rounded-card border border-line bg-surface shadow-sm';
</script>

{#if href}<a {href} class="{base} {padding} transition hover:border-brand {cls}">{@render children()}</a>
{:else}<div class="{base} {padding} {cls}">{@render children()}</div>{/if}
