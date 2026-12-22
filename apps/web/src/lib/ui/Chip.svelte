<script lang="ts">
// A filter that is on or off; `aria-pressed` tells screen readers which ones are on.
import type { Snippet } from 'svelte';

let {
	active = false,
	onclick,
	children,
}: {
	active?: boolean;
	onclick?: () => void;
	children: Snippet;
} = $props();
</script>

<button
	type="button"
	{onclick}
	aria-pressed={active}
	class="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm transition-colors pointer-fine:min-h-9 {active ? 'border-ink bg-ink text-canvas' : 'border-line bg-surface text-ink hover:bg-surface-muted'}"
>
	{@render children()}
</button>
