<script lang="ts">
// What an admin can change about a person: role, public name, and deleting the account.
import { adminUserPatchSchema, type Role, roleInfo, roles } from '@tercero/shared';
import { api, unwrap } from '$lib/api/client.ts';
import type { AdminUserDetail } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { createForm } from '$lib/forms/form.svelte.ts';
import { Button, Field, Input, Section, Sections, Select, toasts } from '$ui';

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

async function setRole(role: Role, select: HTMLSelectElement) {
	const own = self ? '\n\nThis is your own account.' : '';
	try {
		if (
			!confirm(`Make ${user.displayName} ${roleInfo[role].label}?\n\n${roleInfo[role].can}${own}`)
		)
			return;
		await unwrap(api.admin.users[':id'].role.$patch({ param, json: { role } }));
		toasts.push('success', 'Role updated');
		onchanged();
	} finally {
		// Cancelled, or refused (the last admin): show the role the person still has.
		select.value = user.role;
	}
}

async function remove() {
	const effect = user.deletedAt
		? 'This account is already scrubbed. If nothing refers to it, the entry is removed for good.'
		: 'Their personal data is removed and they are signed out for good. Their contributions stay, credited to “Former member”.';
	const own = self ? ' This is your own account.' : '';
	if (!confirm(`Delete ${user.displayName}'s account?\n\n${effect}${own}`)) return;
	await unwrap(api.admin.users[':id'].$delete({ param }));
	toasts.push('success', 'Account deleted');
	onchanged();
}
</script>

<Sections>
	<Section title="Manage account" status={roleInfo[user.role].label}>
		<div class="space-y-4">
			{#if !user.deletedAt}
				<Field label="Role"><Select value={user.role} options={roles.map((r) => ({ value: r, label: roleInfo[r].label }))} onchange={(e) => setRole(e.currentTarget.value as Role, e.currentTarget)} /></Field>
				<form onsubmit={form.submit}>
					<Field group label="Public name" error={form.errors.displayName} hint="Everyone sees this name. Change it only when it is offensive or misleading.">
						<div class="flex gap-2"><Input bind:value={displayName} aria-label="Public name" required maxlength={40} /><Button type="submit" variant="secondary" loading={form.busy} disabled={displayName === user.displayName}>Save</Button></div>
					</Field>
				</form>
			{/if}
			<Button variant="danger" size="sm" onclick={remove}>Delete account</Button>
		</div>
	</Section>
</Sections>
