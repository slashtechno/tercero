<script lang="ts">
// Longer text that someone wrote. What is drawn is listed here; anything else (links, images, HTML) shows as typed.
import { type MarkdownToken, parseMarkdown } from '@tercero/shared';

let { text }: { text: string } = $props();
</script>

{#snippet draw(tokens: MarkdownToken[] = [])}
	{#each tokens as t, i (i)}
		{#if t.type === 'paragraph'}
			<p>{@render draw(t.tokens)}</p>
		{:else if t.type === 'list'}
			<svelte:element this={t.ordered ? 'ol' : 'ul'} start={t.ordered ? t.start : undefined} class="space-y-1 pl-5 {t.ordered ? 'list-decimal' : 'list-disc'}">{@render draw(t.items)}</svelte:element>
		{:else if t.type === 'list_item'}
			<li>{@render draw(t.tokens)}</li>
		{:else if t.type === 'blockquote'}
			<blockquote class="space-y-2 border-l-2 border-line pl-3 text-ink-muted">{@render draw(t.tokens)}</blockquote>
		{:else if t.type === 'strong'}
			<strong class="font-semibold">{@render draw(t.tokens)}</strong>
		{:else if t.type === 'em'}
			<em>{@render draw(t.tokens)}</em>
		{:else if t.type === 'br'}
			<br />
		{:else if t.type === 'text' && t.tokens}
			{@render draw(t.tokens)}
		{:else if t.type === 'text' || t.type === 'escape'}
			{t.text}
		{:else if t.type !== 'space'}
			<span class="whitespace-pre-wrap">{t.raw}</span>
		{/if}
	{/each}
{/snippet}

<div class="space-y-2 break-words">{@render draw(parseMarkdown(text))}</div>
