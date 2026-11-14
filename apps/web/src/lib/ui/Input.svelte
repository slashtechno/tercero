<script lang="ts">
import type { HTMLInputAttributes } from 'svelte/elements';
import { fieldClass } from './fieldClass.ts';

let {
	value = $bindable(''),
	class: cls = '',
	...rest
}: HTMLInputAttributes & { value?: string | number } = $props();
</script>

<input
	bind:value
	class="min-h-11 {fieldClass} {cls}"
	{...rest}
/>
