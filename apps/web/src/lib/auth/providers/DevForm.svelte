<script lang="ts">
// Local development: sign in as any name. Sign-up has nothing to do, so it points to sign-in.
import { Button, Field, Input, TextLink } from '$ui';
import { devSignIn } from './dev-sign-in.ts';

let { mode, next }: { mode: 'sign-in' | 'sign-up'; next: string } = $props();
let name = $state('');
</script>

{#if mode === 'sign-in'}
	<form class="space-y-4" onsubmit={(e) => { e.preventDefault(); if (name.trim()) devSignIn(name.trim()); }}>
		<p class="rounded-xl bg-warn-soft p-3 text-sm text-warn">Development sign-in. Any name works; use <code>admin</code> after promoting it via the API.</p>
		<Field label="Name"><Input bind:value={name} required autocomplete="username" /></Field>
		<Button type="submit" class="w-full">Continue</Button>
	</form>
{:else}
	<p class="text-sm">In development, just <TextLink href="/sign-in?next={encodeURIComponent(next)}">sign in</TextLink> with any name.</p>
{/if}
