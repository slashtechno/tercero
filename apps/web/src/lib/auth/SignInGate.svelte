<script lang="ts">
// Stands in for a page, or part of one, that needs an account. Shows nothing until we know who is here.
import { page } from '$app/state';
import { Button, EmptyState } from '$ui';
import { type GateReason, gateReasons } from './gate.svelte.ts';
import { signInHref } from './next.ts';
import SignInUnavailable from './SignInUnavailable.svelte';
import { session } from './session.svelte.ts';

let { reason }: { reason: GateReason } = $props();
</script>

{#if session.status === 'signed-out'}
	<EmptyState {...gateReasons[reason]}><Button href={signInHref(page.url, reason)}>Sign in</Button></EmptyState>
{:else if session.status === 'unavailable'}
	<SignInUnavailable />
{/if}
