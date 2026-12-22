<script lang="ts">
import type { HTMLSelectAttributes } from 'svelte/elements';
import { cn } from './cn.ts';
import { controlHeight, fieldClass } from './fieldClass.ts';
import Icon from './Icon.svelte';

type Option = { value: string; label: string };
let {
	value = $bindable(''),
	options,
	placeholder,
	class: cls = '',
	...rest
}: HTMLSelectAttributes & {
	value?: string;
	options: readonly Option[];
	placeholder?: string;
} = $props();
</script>

<!-- Our own arrow: the browser's sits against the edge and ignores the padding. -->
<span class={cn('relative block', cls)}>
	<select bind:value class={cn(controlHeight, fieldClass, 'appearance-none truncate pr-9')} {...rest}>
		{#if placeholder}<option value="">{placeholder}</option>{/if}
		{#each options as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
	</select>
	<Icon name="chevron-down" class="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
</span>
