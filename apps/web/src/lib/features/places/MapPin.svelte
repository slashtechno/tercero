<script lang="ts">
// A place on the map: the category's sign colour and pictogram, the same as its tile in the list.
// The selected pin grows and gets a ring, so it is clear which place the preview card belongs to.
import { categoryColor, Icon } from '$ui';

let { category, selected }: { category: { slug: string; icon: string }; selected: boolean } =
	$props();
</script>

<span class="flex size-10 items-center justify-center">
	<span
		class="flex size-8 items-center justify-center rounded-full border-2 border-white text-white shadow-md transition-transform {selected ? 'scale-125 ring-4 ring-ink/30' : ''}"
		style="background:{categoryColor(category.slug)}"
	>
		<Icon name={category.icon} class="size-4" />
	</span>
</span>
