<script lang="ts">
import { onMount } from 'svelte';
import { browser } from '$app/environment';
import { invalidateAll } from '$app/navigation';
import { page } from '$app/state';
import { home } from '$features/communities/home.ts';
import Seo from '$lib/seo/Seo.svelte';
import { pageTitle } from '$lib/seo/site.ts';
import { Button, EmptyState } from '$ui';

const offline = browser && !navigator.onLine;
const notFound = $derived(page.status === 404);
const title = $derived(
	offline ? 'You’re offline' : notFound ? 'Nothing here' : 'Something went wrong',
);
const body = $derived(
	offline
		? 'This page isn’t saved for offline use yet. Reconnect and try again.'
		: notFound
			? page.params.place
				? 'This place may have closed or been removed.'
				: 'This page doesn’t exist, or it has moved.'
			: 'Please try again in a moment.',
);

// The last city was deleted. Forget it, or the *Places* tab would keep leading here.
onMount(() => {
	const city = page.route.id === '/c/[community]/(city)' && page.params.community;
	if (notFound && city && city === home.get()) home.clear();
});
</script>

<!-- No `noindex`: the status (404, 500) already keeps an error out of search. This page also shows when a script of a good
     page fails to load, and then the tag would hide that page. -->
<Seo title={pageTitle(title)} />

<EmptyState {title} {body}>
	<div class="flex justify-center gap-2">
		{#if !notFound}<Button onclick={() => invalidateAll()}>Retry</Button>{/if}
		<Button variant="secondary" href="/c">Home</Button>
	</div>
</EmptyState>
