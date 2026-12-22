<script lang="ts">
// A place on the map: the category's pictogram. The selected pin turns dark and grows, so it is clear which place the
// card (or the row under the mouse) belongs to.
import { Icon } from '$ui';

let { icon, selected }: { icon: string; selected: boolean } = $props();
</script>

<span class="flex size-10 items-center justify-center">
	<span class="flex items-center justify-center rounded-full border-2 shadow-md transition-all {selected ? 'size-10 border-surface bg-ink text-canvas' : 'size-7 border-white bg-brand text-white'}">
		<Icon name={icon} class={selected ? 'size-5' : 'size-3.5'} />
	</span>
</span>
