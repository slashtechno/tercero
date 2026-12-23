<script lang="ts">
// A square in the category's colour with its pictogram. Stands in for a photo, and matches the pin on the map.
import { categoryOf } from '@tercero/shared';
import Icon from './Icon.svelte';

let { category, size = 'md' }: { category: string; size?: 'md' | 'lg' } = $props();
const { icon, color } = $derived(categoryOf(category));
</script>

<span class="flex shrink-0 items-center justify-center rounded-control text-white {size === 'lg' ? 'size-14' : 'size-12'}" style="background:{color}" aria-hidden="true">
	<Icon name={icon} class={size === 'lg' ? 'size-7' : 'size-6'} />
</span>
