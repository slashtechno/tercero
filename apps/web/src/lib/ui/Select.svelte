<script lang="ts">
import type { HTMLSelectAttributes } from 'svelte/elements';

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
	class="min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft {cls}"
	{...rest}
>
	{#if placeholder}<option value="">{placeholder}</option>{/if}
	{#each options as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
</select>
