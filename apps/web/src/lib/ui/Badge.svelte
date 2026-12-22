<script lang="ts">
import type { Snippet } from 'svelte';

let {
	tone = 'neutral',
	children,
}: { tone?: 'neutral' | 'brand' | 'warn' | 'danger'; children: Snippet } = $props();
const tones = {
	neutral: 'bg-surface-muted text-ink-muted',
	brand: 'bg-brand-soft text-brand-ink',
	warn: 'bg-warn-soft text-warn',
	danger: 'bg-danger-soft text-danger-ink',
};
</script>

<span class="inline-flex items-center whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-medium {tones[tone]}">{@render children()}</span>
