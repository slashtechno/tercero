<script lang="ts">
import { page } from '$app/state';
import { safeNext, webAuthProvider } from '$lib/auth';
import ClerkForm from '$lib/auth/providers/ClerkForm.svelte';
import { PageHeader, TextLink } from '$ui';

const next = $derived(safeNext(page.url));
</script>

<svelte:head><title>Create account · Tercero</title></svelte:head>

<PageHeader title="Create account" back="/" />
{#if webAuthProvider === 'clerk'}
	<ClerkForm mode="sign-up" {next} />
{:else}
	<p class="text-sm">In development, just <TextLink href="/sign-in?next={encodeURIComponent(next)}">sign in</TextLink> with any name.</p>
{/if}
