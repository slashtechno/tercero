<script lang="ts">
// The frame around a stack of `Section`s: a rule above, below and between them.
import type { Snippet } from 'svelte';

let { children }: { children: Snippet } = $props();
</script>

<div class="divide-y divide-line border-y border-line">{@render children()}</div>
