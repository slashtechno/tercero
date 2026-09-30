<script lang="ts">
// "Sign in to …" for signed-out visitors; renders nothing while auth is still loading (no flash for members).
import { page } from '$app/state';
import { TextLink } from '$ui';
import { signInHref } from './next.ts';
import { session } from './session.svelte.ts';

let { action }: { action: string } = $props();
</script>

{#if session.status === 'signed-out'}
	<p class="text-sm text-ink-muted"><TextLink href={signInHref(page.url)}>Sign in to {action}</TextLink></p>
{/if}
