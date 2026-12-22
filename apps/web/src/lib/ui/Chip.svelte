<script lang="ts">
// A filter that is on or off; `aria-pressed` tells screen readers which ones are on. With `opens`
// the chip opens a dialog instead.
import type { Snippet } from 'svelte';

let {
	active = false,
	disabled = false,
	onclick,
	opens = false,
	children,
}: {
	active?: boolean;
	disabled?: boolean;
	onclick?: () => void;
	opens?: boolean;
	children: Snippet;
} = $props();
</script>

<button
	type="button"
	{onclick}
	{disabled}
	aria-pressed={opens ? undefined : active}
	aria-haspopup={opens ? 'dialog' : undefined}
	class="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-control border px-3 text-sm transition-colors pointer-fine:min-h-8 disabled:opacity-60 {active ? 'border-ink bg-ink text-canvas' : 'border-line bg-surface text-ink hover:bg-surface-muted'}"
>
	{@render children()}
</button>
