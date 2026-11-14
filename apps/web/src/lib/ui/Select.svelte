<script lang="ts">
import type { HTMLSelectAttributes } from 'svelte/elements';
import { fieldClass } from './fieldClass.ts';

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

<select
	bind:value
	class="min-h-11 {fieldClass} {cls}"
	{...rest}
>
	{#if placeholder}<option value="">{placeholder}</option>{/if}
	{#each options as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
</select>
