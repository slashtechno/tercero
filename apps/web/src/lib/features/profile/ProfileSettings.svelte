<script lang="ts">
// Me → Settings. Private vs public identity is spelled out on screen: only the public name is ever shown to
// other members (leaderboards, community activity), and members can opt out of being credited at all.
import { profilePatchSchema } from '@tercero/shared';
import { api, unwrap } from '$lib/api/client.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { type FieldErrors, validateForm } from '$lib/forms/validate.ts';
import { Button, Field, Icon, Input, toasts } from '$ui';

// svelte-ignore state_referenced_locally
const seed = me.user;
let firstName = $state(seed?.firstName ?? '');
let lastName = $state(seed?.lastName ?? '');
let displayName = $state(seed?.displayName ?? '');
let publicCredit = $state(seed?.publicCredit ?? true);
let emailNotifications = $state(seed?.emailNotifications ?? true);
let errors = $state<FieldErrors>({});
let busy = $state(false);

async function save(e: SubmitEvent) {
	e.preventDefault();
	const r = validateForm(profilePatchSchema, {
		firstName,
		lastName,
		displayName,
		publicCredit,
		emailNotifications,
	});
	if (r.errors) {
		errors = r.errors;
		return;
	}
	errors = {};
	busy = true;
	try {
		await unwrap(api.me.$patch({ json: r.data }));
		await me.refresh();
		toasts.push('success', 'Saved');
	} finally {
		busy = false;
	}
}
</script>

<form onsubmit={save} class="space-y-6">
	<fieldset class="space-y-3 rounded-card border border-line bg-surface p-4">
		<legend class="px-1 text-sm font-medium">Your name <span class="font-normal text-ink-muted">· private</span></legend>
		<p class="text-xs text-ink-muted">Only you and the app's admins can see this.</p>
		<div class="grid grid-cols-2 gap-3">
			<Field label="First name" error={errors.firstName}><Input bind:value={firstName} autocomplete="given-name" /></Field>
			<Field label="Last name" error={errors.lastName}><Input bind:value={lastName} autocomplete="family-name" /></Field>
		</div>
	</fieldset>

	<fieldset class="space-y-3 rounded-card border border-brand/40 bg-brand-soft/40 p-4">
		<legend class="px-1 text-sm font-medium"><Icon name="users" class="inline size-4" /> Public name <span class="font-normal text-ink-muted">· visible to everyone</span></legend>
		<Field label="Shown on leaderboards and in community activity" error={errors.displayName} hint="Tip: a first name and initial, like “Ana R.”">
			<Input bind:value={displayName} required maxlength={40} />
		</Field>
		<label class="flex items-start gap-3 text-sm">
			<input type="checkbox" class="mt-0.5 size-5 accent-brand" bind:checked={publicCredit} />
			<span><span class="font-medium">Credit me publicly</span><br /><span class="text-ink-muted">When off, your contributions still count but appear anonymously, and you're left off leaderboards.</span></span>
		</label>
	</fieldset>

	<label class="flex items-start gap-3 rounded-card border border-line bg-surface p-4 text-sm">
		<input type="checkbox" class="mt-0.5 size-5 accent-brand" bind:checked={emailNotifications} />
		<span><span class="font-medium">Email me</span> when my suggestions or photos are reviewed{#if !me.user?.email} <span class="text-ink-muted">(no email on your account)</span>{/if}</span>
	</label>

	<Button type="submit" loading={busy} class="w-full">Save settings</Button>
</form>
