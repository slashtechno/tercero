<script lang="ts">
// Square sign with the category pictogram. Stands in for a photo and doubles as the category key.
import { categoryColor } from './categoryColor.ts';
import Icon from './Icon.svelte';

let { category, size = 'md' }: { category: { slug: string; icon: string }; size?: 'md' | 'lg' } =
	$props();
</script>

<span
	class="flex shrink-0 items-center justify-center rounded-lg text-white {size === 'lg' ? 'size-14' : 'size-12'}"
	style="background:{categoryColor(category.slug)}"
	aria-hidden="true"
>
	<Icon name={category.icon} class={size === 'lg' ? 'size-7' : 'size-6'} />
</span>
