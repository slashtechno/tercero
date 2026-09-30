<script lang="ts">
// Clerk context plus the bridge that mirrors it into the vendor-neutral `session`.
import type { Snippet } from 'svelte';
import { ClerkProvider } from 'svelte-clerk';
import { clerkPublishableKey } from '../config.ts';
import ClerkBridge from './ClerkBridge.svelte';

const { children }: { children: Snippet } = $props();
</script>

<ClerkProvider publishableKey={clerkPublishableKey}>
	<ClerkBridge />
	{@render children()}
</ClerkProvider>
