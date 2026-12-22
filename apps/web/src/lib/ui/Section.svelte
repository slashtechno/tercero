<script lang="ts">
// A collapsible block with a title and a short status on the right, e.g. "Optional" or "2 answered".
// Used to keep long forms and place pages short: one line per group until opened.
import { onMount, type Snippet } from 'svelte';
import Icon from './Icon.svelte';

// `open` only sets the first state, once, on mount. After that the person decides. It is deliberately not a reactive
// attribute: Svelte would re-apply it whenever the title or status text changes, closing the panel mid-edit.
let {
	title,
	status,
	open = false,
	children,
}: { title: string; status?: string; open?: boolean; children: Snippet } = $props();
let el: HTMLDetailsElement;
onMount(() => {
	el.open = open;
});
</script>

<details bind:this={el} class="group">
	<summary class="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 font-semibold">
		<span class="shrink-0">{title}</span>
		<span class="flex min-w-0 items-center gap-1 text-sm font-normal text-ink-muted"><span class="truncate">{status}</span><Icon name="chevron-right" class="size-4 shrink-0 transition-transform group-open:rotate-90" /></span>
	</summary>
	<div class="pb-3">{@render children()}</div>
</details>
