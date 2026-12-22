<script lang="ts">
// A row that scrolls sideways. Shows a fade at each edge that has more to see, and arrow buttons for mouse users
// (touch users swipe). Put one flex row inside. Every sideways scroller in the app uses this.
import type { Snippet } from 'svelte';
import Icon from './Icon.svelte';

let {
	children,
	bleed = false,
	fade = 'from-canvas',
	class: className = '',
}: {
	children: Snippet;
	/** Let the row run to the screen edges, past the page's 1rem side padding. Not from `lg` up, where a map can be beside it. */
	bleed?: boolean;
	/** Tailwind `from-*` colour of the edge fade: match the background behind the row. */
	fade?: string;
	class?: string;
} = $props();

let scroller: HTMLDivElement;
let inner: HTMLDivElement;
let atStart = $state(true);
let atEnd = $state(true);

function measure() {
	atStart = scroller.scrollLeft <= 1;
	atEnd = scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 1;
}
// Re-measure when the row or its content changes size (categories arrive, the window resizes).
$effect(() => {
	measure();
	const watch = new ResizeObserver(measure);
	watch.observe(scroller);
	watch.observe(inner);
	return () => watch.disconnect();
});
const step = (dir: 1 | -1) =>
	scroller.scrollBy({ left: dir * scroller.clientWidth * 0.7, behavior: 'smooth' });

const edge =
	'pointer-events-none absolute inset-y-0 w-12 to-transparent pointer-fine:w-20 pointer-fine:from-45%';
const arrow =
	'absolute top-1/2 z-10 hidden size-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink pointer-fine:flex';
</script>

<div class="relative {bleed ? 'max-lg:-mx-4' : ''} {className}">
	<div bind:this={scroller} onscroll={measure} class="no-scrollbar overflow-x-auto {bleed ? 'max-lg:px-4' : ''}">
		<div bind:this={inner} class="w-max min-w-full">{@render children()}</div>
	</div>
	{#if !atStart}
		<div class="{edge} bg-linear-to-r left-0 {fade}" aria-hidden="true"></div>
		<button type="button" tabindex="-1" aria-hidden="true" class="{arrow} left-0" onclick={() => step(-1)}><Icon name="chevron-left" class="size-4" /></button>
	{/if}
	{#if !atEnd}
		<div class="{edge} bg-linear-to-l right-0 {fade}" aria-hidden="true"></div>
		<button type="button" tabindex="-1" aria-hidden="true" class="{arrow} right-0" onclick={() => step(1)}><Icon name="chevron-right" class="size-4" /></button>
	{/if}
</div>
