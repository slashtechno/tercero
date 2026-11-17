<script lang="ts">
import type { Snippet } from 'svelte';
import { listClass } from './classes.ts';
import { cn } from './cn.ts';

// A divided list in a bordered box. Put one <li> per row in it; an empty list draws nothing.
let { children, class: cls = '' }: { children: Snippet; class?: string } = $props();
</script>

<ul class={cn(listClass, cls)}>{@render children()}</ul>
