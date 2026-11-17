<script lang="ts">
import type { HTMLTextareaAttributes } from 'svelte/elements';
import { cn } from './cn.ts';
import { fieldClass } from './fieldClass.ts';

let {
	value = $bindable(''),
	class: cls = '',
	...rest
}: HTMLTextareaAttributes & { value?: string } = $props();
</script>

<textarea
	bind:value
	class={cn('min-h-24', fieldClass, cls)}
	{...rest}
></textarea>
