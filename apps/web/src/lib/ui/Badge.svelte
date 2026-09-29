<script lang="ts">
import type { Snippet } from 'svelte';

let {
	tone = 'neutral',
	children,
}: { tone?: 'neutral' | 'brand' | 'warn' | 'danger'; children: Snippet } = $props();
const tones = {
	neutral: 'bg-surface-muted text-ink-muted',
	brand: 'bg-brand-soft text-brand-strong',
	warn: 'bg-warn-soft text-warn',
	danger: 'bg-danger-soft text-danger',
};
</script>

<span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium {tones[tone]}">{@render children()}</span>
