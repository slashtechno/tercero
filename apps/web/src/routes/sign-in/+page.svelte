<script lang="ts">
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { safeNext, session, webAuthProvider } from '$lib/auth';
import ClerkForm from '$lib/auth/providers/ClerkForm.svelte';
import { devSignIn } from '$lib/auth/providers/dev-sign-in.ts';
import { Button, Field, Input, PageHeader } from '$ui';

const next = $derived(safeNext(page.url));
let name = $state('');
$effect(() => {
	if (session.signedIn) goto(next, { replaceState: true });
});
</script>

<svelte:head><title>Sign in · Tercero</title></svelte:head>

<PageHeader title="Sign in" back="/" />

{#if webAuthProvider === 'clerk'}
	<ClerkForm mode="sign-in" {next} />
{:else}
	<form class="space-y-4" onsubmit={(e) => { e.preventDefault(); if (name.trim()) devSignIn(name.trim()); }}>
		<p class="rounded-xl bg-warn-soft p-3 text-sm text-warn">Development sign-in. Any name works; use <code>admin</code> after promoting it via the API.</p>
		<Field label="Name"><Input bind:value={name} required autocomplete="username" /></Field>
		<Button type="submit" class="w-full">Continue</Button>
	</form>
{/if}
