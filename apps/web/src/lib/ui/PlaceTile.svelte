<script lang="ts">
// A square with the category's pictogram. Stands in for a photo.
import Icon from './Icon.svelte';

let { icon, size = 'md' }: { icon: string; size?: 'md' | 'lg' } = $props();
</script>

<span class="flex shrink-0 items-center justify-center rounded-control bg-surface-muted text-ink-muted {size === 'lg' ? 'size-12' : 'size-10'}" aria-hidden="true">
	<Icon name={icon} class={size === 'lg' ? 'size-6' : 'size-5'} />
</span>
