<script lang="ts">
// One row of a list: a title over a line of detail, with room before and after. A link when it has `href`.
import type { Snippet } from 'svelte';
import { cn } from './cn.ts';
import Icon from './Icon.svelte';

let {
	href,
	title,
	detail,
	lead,
	end,
	arrow = false,
	class: cls = '',
}: {
	href?: string;
	title: string | Snippet;
	detail: string | Snippet;
	/** Before the text, such as an avatar. */
	lead?: Snippet;
	/** After the text, such as a badge. */
	end?: Snippet;
	arrow?: boolean;
	class?: string;
} = $props();
</script>

{#snippet text(value: string | Snippet)}{#if typeof value === 'string'}{value}{:else}{@render value()}{/if}{/snippet}

<svelte:element this={href ? 'a' : 'div'} {href} class={cn('flex min-h-12 min-w-0 items-center gap-3 px-3 py-2', href && 'hover:bg-surface-muted', cls)}>
	{@render lead?.()}
	<span class="min-w-0 flex-1">
		<span class="block truncate text-sm font-medium">{@render text(title)}</span>
		<span class="block truncate text-sm text-ink-muted">{@render text(detail)}</span>
	</span>
	{@render end?.()}
	{#if arrow}<Icon name="chevron-right" class="size-4 shrink-0 text-ink-muted" />{/if}
</svelte:element>
