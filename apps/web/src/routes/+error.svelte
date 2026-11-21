<script lang="ts">
import { invalidateAll } from '$app/navigation';
import { page } from '$app/state';
import { home } from '$features/communities/home.ts';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { Button, EmptyState } from '$ui';

const offline = typeof navigator !== 'undefined' && !navigator.onLine;
const notFound = $derived(page.status === 404);
// A remembered community that no longer exists would send "Home" straight back here.
$effect(() => {
	if (notFound && page.url.pathname === `/c/${home.get()}`) home.clear();
});
const title = $derived(
	offline ? 'You’re offline' : notFound ? 'Not found' : 'Something went wrong',
);
const body = $derived(
	offline
		? 'This page isn’t saved for offline use yet. Reconnect and try again.'
		: notFound
			? 'This page doesn’t exist, or it has moved.'
			: 'Please try again in a moment.',
);
</script>

<Seo title={pageTitle(title)} noindex />

<EmptyState {title} {body}>
	<div class="flex justify-center gap-2">
		{#if !notFound}<Button onclick={() => invalidateAll()}>Retry</Button>{/if}
		<Button variant="secondary" href="/">Home</Button>
	</div>
</EmptyState>
