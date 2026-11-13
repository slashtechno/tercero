<script lang="ts">
// Tells the user they're seeing saved data. navigator.onLine works in browsers and in the native WebViews.
import { onMount } from 'svelte';
import Icon from './Icon.svelte';

let online = $state(typeof navigator === 'undefined' ? true : navigator.onLine);
// Read the real state again after hydration: the value at creation time can be stale.
onMount(() => {
	online = navigator.onLine;
});
</script>

<svelte:window ononline={() => (online = true)} onoffline={() => (online = false)} />

{#if !online}
	<div class="sticky top-0 z-50 flex items-center justify-center gap-2 bg-warn-soft px-4 py-2 text-sm text-warn" role="status">
		<Icon name="wifi-off" />You're offline. Showing places you've viewed recently.
	</div>
{/if}
