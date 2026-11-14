<script lang="ts">
import { hasRole } from '@tercero/authz';
import type { Role } from '@tercero/shared';
import type { Snippet } from 'svelte';
import { EmptyState, Spinner } from '$ui';
import { me } from './me.svelte.ts';
import SignInPrompt from './SignInPrompt.svelte';
import { session } from './session.svelte.ts';

// The gate for a staff screen: a spinner while the session loads, a sign-in prompt, a "not allowed" message,
// then the content. The API still checks the role; this only decides what to show.
let {
	role,
	action,
	denied,
	children,
}: {
	role: Role;
	/** Finishes "Sign in to …" on the prompt. */
	action: string;
	denied: { title: string; body?: string };
	children: Snippet;
} = $props();
</script>

{#if session.status === 'loading' || me.loading}<Spinner />
{:else if !session.signedIn}<SignInPrompt {action} />
{:else if !hasRole(me.principal, role)}<EmptyState title={denied.title} body={denied.body} />
{:else}{@render children()}{/if}
