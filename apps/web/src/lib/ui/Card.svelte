<script lang="ts">
import type { Snippet } from 'svelte';
import { cn } from './cn.ts';

let {
	children,
	class: cls = '',
	href,
	padding = 'p-4',
}: { children: Snippet; class?: string; href?: string; padding?: string } = $props();
// min-w-0 lets a card shrink inside grid/flex lists instead of widening them to its content.
const base = 'block min-w-0 rounded-card border border-line bg-surface shadow-sm';
const className = $derived(cn(base, padding, href && 'transition hover:border-brand', cls));
</script>

{#if href}<a {href} class={className}>{@render children()}</a>
{:else}<div class={className}>{@render children()}</div>{/if}
