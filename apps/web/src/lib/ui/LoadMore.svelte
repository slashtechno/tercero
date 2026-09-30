<script lang="ts">
import Button from './Button.svelte';

// Footer of a paged list; renders nothing once everything is loaded.
let {
	hasMore,
	busy = false,
	onclick,
	class: cls = '',
}: { hasMore: boolean; busy?: boolean; onclick: () => void; class?: string } = $props();
</script>

{#if hasMore}
	<Button variant="secondary" class="mt-3 w-full {cls}" loading={busy} {onclick}>Show more</Button>
{/if}
