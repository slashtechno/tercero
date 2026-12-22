<script lang="ts">
// A place on the map: the category's colour and pictogram, the same as its tile in the list. The selected pin grows and
// gets a ring, so it is clear which place the card (or the row under the mouse) belongs to.
import { categoryColor, Icon } from '$ui';

let { category, selected }: { category: { slug: string; icon: string }; selected: boolean } =
	$props();
</script>

<span class="flex size-10 items-center justify-center">
	<span class="flex items-center justify-center rounded-full border-2 border-white text-white shadow-md transition-all {selected ? 'size-10 ring-4 ring-ink/30' : 'size-8'}" style="background:{categoryColor(category.slug)}">
		<Icon name={category.icon} class={selected ? 'size-5' : 'size-4'} />
	</span>
</span>
