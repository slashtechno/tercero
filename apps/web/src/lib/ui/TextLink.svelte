<script lang="ts">
// Inline link in running text.
import type { Snippet } from 'svelte';
import type { HTMLAnchorAttributes } from 'svelte/elements';
import { cn } from './cn.ts';

let { children, class: cls = '', ...rest }: HTMLAnchorAttributes & { children: Snippet } = $props();
</script>

<a class={cn('text-brand-ink underline', cls)} {...rest}>{@render children()}</a>
