<script lang="ts">
import type { Snippet } from 'svelte';
import { cn } from './cn.ts';

let { children, class: cls = '' }: { children: Snippet; class?: string } = $props();
</script>

<!-- min-w-0 lets a card shrink inside grid/flex lists instead of widening them to its content. -->
<div class={cn('min-w-0 rounded-card border border-line bg-surface p-4 shadow-sm', cls)}>{@render children()}</div>
