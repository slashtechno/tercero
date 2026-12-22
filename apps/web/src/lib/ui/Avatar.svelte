<script lang="ts">
import { cn } from './cn.ts';

// The first letter of a person's name in a circle.
let { name, class: cls = 'size-12 text-lg' }: { name: string; class?: string } = $props();
</script>

<span class={cn('flex shrink-0 items-center justify-center rounded-full bg-brand font-semibold text-white', cls)} aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
