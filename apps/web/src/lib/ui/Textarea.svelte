<script lang="ts">
import type { HTMLTextareaAttributes } from 'svelte/elements';
import { fieldClass } from './fieldClass.ts';

let {
	value = $bindable(''),
	class: cls = '',
	...rest
}: HTMLTextareaAttributes & { value?: string } = $props();
</script>

<textarea
	bind:value
	class="min-h-24 {fieldClass} {cls}"
	{...rest}
></textarea>
