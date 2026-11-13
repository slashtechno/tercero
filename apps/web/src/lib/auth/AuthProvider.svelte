<script lang="ts">
// Wraps the app in whichever sign-in implementation is active. Nothing else knows which one it is.
import type { Snippet } from 'svelte';
import { authUi } from './providers/index.ts';

const { children }: { children: Snippet } = $props();
</script>

<authUi.Root>{@render children()}</authUi.Root>
