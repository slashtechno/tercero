<script lang="ts">
import { brand } from '@tercero/shared';
import { invalidateAll } from '$app/navigation';
import { page } from '$app/state';
import { Button, EmptyState } from '$ui';

const offline = typeof navigator !== 'undefined' && !navigator.onLine;
const notFound = $derived(page.status === 404);
const title = $derived(
	offline ? 'You’re offline' : notFound ? 'Not found' : 'Something went wrong',
);
const body = $derived(
	offline
		? 'This page isn’t saved for offline use yet. Reconnect and try again.'
		: notFound
			? (page.error?.message ?? 'This page doesn’t exist.')
			: 'Please try again in a moment.',
);
</script>

<svelte:head><title>{title} · {brand.name}</title></svelte:head>

<EmptyState {title} {body}>
	<div class="flex justify-center gap-2">
		{#if !notFound}<Button onclick={() => invalidateAll()}>Retry</Button>{/if}
		<Button variant="secondary" href="/">Home</Button>
	</div>
</EmptyState>
