<script lang="ts">
// Picks the auth implementation once, at the root layout. Nothing else knows which one is active.
import type { Snippet } from 'svelte';
import { webAuthProvider } from './config.ts';
import ClerkRoot from './providers/ClerkRoot.svelte';
import DevBridge from './providers/DevBridge.svelte';

const { children }: { children: Snippet } = $props();
</script>

{#if webAuthProvider === 'clerk'}
	<ClerkRoot>{@render children()}</ClerkRoot>
{:else}
	<DevBridge />
	{@render children()}
{/if}
