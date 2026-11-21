<script lang="ts">
// Tells the user they're seeing saved data. navigator.onLine works in browsers and in the native WebViews.
// While it shows, `data-offline` on <html> moves the full-screen map and its floating controls down by the banner's height (--banner-h in app.css).
import { onMount } from 'svelte';
import Icon from './Icon.svelte';

// Online until hydration says otherwise: on the server `navigator.onLine` is undefined, which would render the banner.
let online = $state(true);
onMount(() => {
	online = navigator.onLine;
});
$effect(() => {
	document.documentElement.toggleAttribute('data-offline', !online);
	return () => document.documentElement.removeAttribute('data-offline');
});
</script>

<svelte:window ononline={() => (online = true)} onoffline={() => (online = false)} />

{#if !online}
	<div class="sticky top-0 z-50 flex h-9 items-center justify-center gap-2 whitespace-nowrap bg-warn-soft px-4 text-sm text-warn" role="status">
		<Icon name="wifi-off" />Offline. Showing saved places.
	</div>
{/if}
