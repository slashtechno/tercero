<script lang="ts">
import type { HTMLInputAttributes } from 'svelte/elements';
import { cn } from './cn.ts';
import { controlHeight, fieldClass } from './fieldClass.ts';

let {
	value = $bindable(''),
	class: cls = '',
	...rest
}: HTMLInputAttributes & { value?: string | number } = $props();
</script>

<input
	bind:value
	class={cn(controlHeight, fieldClass, cls)}
	{...rest}
/>
