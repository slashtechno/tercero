<script lang="ts">
// Selectable pill for filters; `aria-pressed` tells screen readers which ones are on.
import type { Snippet } from 'svelte';

let {
	active = false,
	disabled = false,
	onclick,
	children,
}: { active?: boolean; disabled?: boolean; onclick?: () => void; children: Snippet } = $props();
</script>

<button
	type="button"
	{onclick}
	{disabled}
	aria-pressed={active}
	class="inline-flex min-h-10 shrink-0 items-center rounded-full border px-3 py-1.5 text-sm transition disabled:opacity-60 {active ? 'border-brand bg-brand text-white' : 'border-line bg-surface text-ink hover:bg-surface-muted'}"
>
	{@render children()}
</button>
