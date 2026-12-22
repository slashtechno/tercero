<script lang="ts">
// A short text set apart from the page: someone's words, or a warning.
import type { Snippet } from 'svelte';

let { tone = 'neutral', children }: { tone?: 'neutral' | 'warn'; children: Snippet } = $props();
const tones = { neutral: 'bg-surface-muted', warn: 'bg-warn-soft text-warn' };
</script>

<div class="rounded-control p-3 text-sm {tones[tone]}">{@render children()}</div>
