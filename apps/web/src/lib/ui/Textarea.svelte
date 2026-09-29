<script lang="ts">
import type { HTMLTextareaAttributes } from 'svelte/elements';

let {
	value = $bindable(''),
	class: cls = '',
	...rest
}: HTMLTextareaAttributes & { value?: string } = $props();
</script>

<textarea
	bind:value
	class="min-h-24 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft {cls}"
	{...rest}
></textarea>
