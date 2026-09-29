<script lang="ts">
import { SignIn } from 'svelte-clerk/client';
import { goto } from '$app/navigation';
import { session, webAuthProvider } from '$lib/auth';
import { devSignIn } from '$lib/auth/providers/dev-sign-in.ts';
import { Button, Field, Input, PageHeader } from '$ui';

let name = $state('');
$effect(() => {
	if (session.signedIn) goto('/', { replaceState: true });
});
</script>

<PageHeader title="Sign in" back="/" />

{#if webAuthProvider === 'clerk'}
	<SignIn routing="hash" signUpUrl="/sign-up" />
{:else}
	<form class="space-y-4" onsubmit={(e) => { e.preventDefault(); devSignIn(name.trim()); }}>
		<p class="rounded-xl bg-warn-soft p-3 text-sm text-warn">Development sign-in. Any name works; use <code>admin</code> after promoting it via the API.</p>
		<Field label="Name"><Input bind:value={name} required autocomplete="username" /></Field>
		<Button type="submit" class="w-full">Continue</Button>
	</form>
{/if}
