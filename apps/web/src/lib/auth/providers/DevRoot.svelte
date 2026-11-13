<script lang="ts">
// Local development: wraps the app like ClerkRoot does, but with the dev sign-in.
import type { Snippet } from 'svelte';
import DevBridge from './DevBridge.svelte';

const { children }: { children: Snippet } = $props();
</script>

<DevBridge />
{@render children()}
