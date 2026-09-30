<script lang="ts">
// Inline link in running text.
import type { Snippet } from 'svelte';
import type { HTMLAnchorAttributes } from 'svelte/elements';

let { children, class: cls = '', ...rest }: HTMLAnchorAttributes & { children: Snippet } = $props();
</script>

<a class="text-brand underline {cls}" {...rest}>{@render children()}</a>
