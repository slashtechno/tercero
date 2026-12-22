<script lang="ts">
import type { Snippet } from 'svelte';
import { listClass } from './classes.ts';

// A divided list in a bordered box. Put one <li> per row in it; an empty list draws nothing.
let { children }: { children: Snippet } = $props();
</script>

<ul class={listClass}>{@render children()}</ul>
