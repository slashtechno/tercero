<script lang="ts">
import { hasRole } from '@tercero/authz';
import type { Role } from '@tercero/shared';
import type { Snippet } from 'svelte';
import { Button, EmptyState, Loading } from '$ui';
import type { GateReason } from './gate.svelte.ts';
import { me } from './me.svelte.ts';
import SignInGate from './SignInGate.svelte';
import { session } from './session.svelte.ts';

// The gate for a screen that needs an account (role MEMBER) or a role: a spinner while the session loads, a sign-in prompt, a "not allowed" message,
// then the content. The API still checks the role; this only decides what to show.
let {
	role,
	reason = 'staff',
	denied,
	children,
}: {
	role: Role;
	/** What the sign-in prompt says. */
	reason?: GateReason;
	/** Shown to someone whose role is too low. Every account is at least a MEMBER, so that one never shows it. */
	denied?: { title: string; body?: string };
	children: Snippet;
} = $props();
</script>

{#if session.status === 'loading' || me.loading}<Loading />
{:else if me.status === 'failed' && session.signedIn}<EmptyState title="Couldn't check your account" body="Check your connection and try again."><Button onclick={() => me.refresh()}>Try again</Button></EmptyState>
{:else if !session.signedIn}<SignInGate {reason} />
{:else if !hasRole(me.principal, role)}<EmptyState title={denied?.title ?? 'You can\'t open this page'} body={denied?.body} />
{:else}{@render children()}{/if}
