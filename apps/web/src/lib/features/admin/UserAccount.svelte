<script lang="ts">
// What an admin can change about a person: role, public name, and deleting the account.
import { adminUserPatchSchema, type Role, roleInfo, roles } from '@tercero/shared';
import { goto } from '$app/navigation';
import { api, unwrap } from '$lib/api/client.ts';
import type { AdminUserDetail } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { createForm } from '$lib/forms/form.svelte.ts';
import { Button, confirmAction, Field, Input, Section, Sections, Select, toasts } from '$ui';

let { user, onchanged }: { user: AdminUserDetail; onchanged: () => void } = $props();
const self = $derived(user.id === me.principal?.userId);
const param = $derived({ id: user.id });

// svelte-ignore state_referenced_locally
let displayName = $state(user.displayName);
const form = createForm({
	schema: () => adminUserPatchSchema,
	values: () => ({ displayName }),
	save: async (json) => {
		await unwrap(api.admin.users[':id'].$patch({ param, json }));
		toasts.push('success', 'Public name changed');
		onchanged();
	},
});

const own = $derived(self ? ' This is your own account.' : '');

async function setRole(role: Role, select: HTMLSelectElement) {
	try {
		const { label, can } = roleInfo[role];
		const yes = await confirmAction({
			title: `Make ${user.displayName} ${/^[AEIOU]/.test(label) ? 'an' : 'a'} ${label.toLowerCase()}?`,
			body: `They can: ${can.charAt(0).toLowerCase()}${can.slice(1)}${own}`,
			action: 'Change role',
		});
		if (!yes) return;
		await unwrap(api.admin.users[':id'].role.$patch({ param, json: { role } }));
		toasts.push('success', 'Role changed');
		onchanged();
	} finally {
		// Cancelled, or refused (the last admin): show the role the person still has.
		select.value = user.role;
	}
}

async function remove() {
	const yes = await confirmAction({
		title: user.deletedAt ? 'Remove this empty record?' : `Delete ${user.displayName}'s account?`,
		body: user.deletedAt
			? 'The personal data is already gone. This removes the record too, if nothing uses it.'
			: `Their name, email, saves, follows and confirmations are deleted, and suggestions still waiting are withdrawn. Their places and photos stay, credited to “Former member”. You can't undo this.${own}`,
		action: user.deletedAt ? 'Remove' : 'Delete account',
		tone: 'danger',
	});
	if (!yes) return;
	await unwrap(api.admin.users[':id'].$delete({ param }));
	toasts.push('success', user.deletedAt ? 'Removed' : 'Account deleted');
	// The record is gone after a second delete, so this page has nothing left to show.
	if (user.deletedAt) await goto('/admin?tab=users');
	else onchanged();
}
</script>

<Sections>
	<Section title="Role, name and account" status={roleInfo[user.role].label}>
		<div class="space-y-4">
			{#if !user.deletedAt}
				<Field label="Role"><Select value={user.role} options={roles.map((r) => ({ value: r, label: roleInfo[r].label }))} onchange={(e) => setRole(e.currentTarget.value as Role, e.currentTarget)} /></Field>
				<form onsubmit={form.submit}>
					<Field group label="Public name" error={form.errors.displayName} hint="Everyone sees it. Change it only if it is offensive or misleading.">
						<div class="flex gap-2"><Input bind:value={displayName} aria-label="Public name" required maxlength={40} /><Button type="submit" variant="secondary" loading={form.busy} disabled={displayName === user.displayName}>Save</Button></div>
					</Field>
				</form>
			{/if}
			<Button variant="danger" size="sm" onclick={remove}>{user.deletedAt ? 'Remove record' : 'Delete account'}</Button>
		</div>
	</Section>
</Sections>
