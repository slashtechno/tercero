<script lang="ts">
// Picks the auth implementation once, at the root layout. Nothing else knows which one is active.
import type { Snippet } from 'svelte';
import { ClerkProvider } from 'svelte-clerk';
import { clerkPublishableKey, webAuthProvider } from './config.ts';
import ClerkBridge from './providers/ClerkBridge.svelte';
import DevBridge from './providers/DevBridge.svelte';

const { children }: { children: Snippet } = $props();
</script>

{#if webAuthProvider === 'clerk'}
	<ClerkProvider publishableKey={clerkPublishableKey}>
		<ClerkBridge />
		{@render children()}
	</ClerkProvider>
{:else}
	<DevBridge />
	{@render children()}
{/if}
