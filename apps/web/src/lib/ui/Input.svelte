<script lang="ts">
import type { HTMLInputAttributes } from 'svelte/elements';

let {
	value = $bindable(''),
	class: cls = '',
	...rest
}: HTMLInputAttributes & { value?: string | number } = $props();
</script>

<input
	bind:value
	class="min-h-11 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft {cls}"
	{...rest}
/>
