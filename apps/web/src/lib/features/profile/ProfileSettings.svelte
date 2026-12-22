<script lang="ts">
// Me → Settings: who sees which name is spelled out on screen. Visitors see none.
import { profilePatchSchema } from '@tercero/shared';
import { api, unwrap } from '$lib/api/client.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { createForm } from '$lib/forms/form.svelte.ts';
import { Button, Card, Checkbox, Field, Input, toasts } from '$ui';

// svelte-ignore state_referenced_locally
const seed = me.user;
let firstName = $state(seed?.firstName ?? '');
let lastName = $state(seed?.lastName ?? '');
let displayName = $state(seed?.displayName ?? '');
let emailNotifications = $state(seed?.emailNotifications ?? true);
const form = createForm({
	schema: () => profilePatchSchema,
	values: () => ({ firstName, lastName, displayName, emailNotifications }),
	save: async (data) => {
		await unwrap(api.me.$patch({ json: data }));
		await me.refresh();
		toasts.push('success', 'Saved');
	},
});
</script>

<form onsubmit={form.submit} class="space-y-6">
	<Card class="space-y-4">
		<Field label="Display name" error={form.errors.displayName} hint="Moderators see it beside what you send. A first name and initial works well, like “Ana R.”">
			<Input bind:value={displayName} required maxlength={40} />
		</Field>
	</Card>

	<Card class="space-y-3">
		<h2 class="text-sm font-medium">Your name <span class="font-normal text-ink-muted">· only you and admins see it</span></h2>
		<div class="grid grid-cols-2 gap-3">
			<Field label="First name" error={form.errors.firstName}><Input bind:value={firstName} autocomplete="given-name" /></Field>
			<Field label="Last name" error={form.errors.lastName}><Input bind:value={lastName} autocomplete="family-name" /></Field>
		</div>
	</Card>

	<label class="flex items-start gap-3 rounded-card border border-line bg-surface p-4 text-sm">
		<Checkbox bind:checked={emailNotifications} />
		<span><span class="font-medium">Email me</span> when my suggestions or photos are reviewed{#if !me.user?.email} <span class="text-ink-muted">(no email on your account)</span>{/if}</span>
	</label>

	<Button type="submit" loading={form.busy} class="w-full">Save settings</Button>
</form>
