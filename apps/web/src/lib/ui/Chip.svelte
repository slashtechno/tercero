<script lang="ts">
// Selectable pill for filters.
import type { Snippet } from 'svelte';

let {
	active = false,
	onclick,
	children,
}: { active?: boolean; onclick?: () => void; children: Snippet } = $props();
</script>

<button
	type="button"
	{onclick}
	class="shrink-0 rounded-full border px-3 py-1.5 text-sm transition {active ? 'border-brand bg-brand text-white' : 'border-line bg-surface text-ink hover:bg-surface-muted'}"
>
	{@render children()}
</button>
