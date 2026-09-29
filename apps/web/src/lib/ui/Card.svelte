<script lang="ts">
import type { Snippet } from 'svelte';

let {
	children,
	class: cls = '',
	href,
}: { children: Snippet; class?: string; href?: string } = $props();
const base = 'block rounded-card border border-line bg-surface p-4 shadow-sm';
</script>

{#if href}<a {href} class="{base} transition hover:border-brand {cls}">{@render children()}</a>
{:else}<div class="{base} {cls}">{@render children()}</div>{/if}
