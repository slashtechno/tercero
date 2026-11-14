<script lang="ts">
import { type Role, roleInfo, roles } from '@tercero/shared';
import { api, unwrap } from '$lib/api/client.ts';
import { debouncedReload, Paged } from '$lib/api/paged.svelte.ts';
import type { AdminUser } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { Button, Input, PagedList, Select, toasts } from '$ui';
import UserDetail from './UserDetail.svelte';

let q = $state('');
let openId = $state<string | null>(null);
const users = new Paged<AdminUser>((cursor) =>
	unwrap(api.admin.users.$get({ query: { q: q || undefined, cursor } })),
);
$effect(() => debouncedReload(users, () => q));

async function setRole(u: AdminUser, role: Role, select: HTMLSelectElement) {
	const self = u.id === me.principal?.userId ? '\n\nThis is your own account.' : '';
	if (!confirm(`Make ${u.displayName} ${roleInfo[role].label}?\n\n${roleInfo[role].can}${self}`)) {
		select.value = u.role;
		return;
	}
	try {
		await unwrap(api.admin.users[':id'].role.$patch({ param: { id: u.id }, json: { role } }));
		u.role = role;
		toasts.push('success', 'Role updated');
	} catch (err) {
		select.value = u.role; // e.g. the last-admin guard refused; show the role the user still has
		throw err;
	}
}

async function remove(u: AdminUser) {
	const self = u.id === me.principal?.userId ? ' This is your own account.' : '';
	if (
		!confirm(
			`Delete ${u.displayName}'s account?\n\n${u.deletedAt ? 'This account is already scrubbed. If nothing refers to it, the entry is removed for good.' : 'Their personal data is removed and they are signed out for good. Their contributions stay, credited to “Former member”.'}${self}`,
		)
	)
		return;
	await unwrap(api.admin.users[':id'].$delete({ param: { id: u.id } }));
	await users.reload();
	toasts.push('success', 'Account deleted');
}
</script>

<Input type="search" placeholder="Search users" bind:value={q} class="mb-3" />
<PagedList list={users} divided empty={{ title: 'No matching users' }} errorTitle="Couldn't load users">
	{#snippet row(u)}
		<div class="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 p-3 text-sm">
			<div class="min-w-0 flex-1 basis-48"><p class="truncate font-medium">{[u.firstName, u.lastName].filter(Boolean).join(' ') || u.displayName} <span class="font-normal text-ink-muted">· public: {u.displayName}{u.publicCredit ? '' : ' (anonymous)'}</span></p><p class="truncate text-xs text-ink-muted">{u.email ?? u.authSubject} · joined {u.createdAt.slice(0, 10)}{u.deletedAt ? ' · deleted' : ''}</p></div>
			<div class="flex shrink-0 items-center gap-2">
				<Select value={u.role} options={roles.map((r) => ({ value: r, label: roleInfo[r].label }))} class="w-36" onchange={(e) => setRole(u, e.currentTarget.value as Role, e.currentTarget)} />
				<Button variant="secondary" size="sm" onclick={() => (openId = openId === u.id ? null : u.id)} aria-expanded={openId === u.id}>Details</Button>
				<Button variant="danger" size="sm" onclick={() => remove(u)} aria-label="Delete {u.displayName}'s account">Delete</Button>
			</div>
		</div>
		{#if openId === u.id}<UserDetail id={u.id} />{/if}
	{/snippet}
</PagedList>
<dl class="mt-4 space-y-1 text-xs text-ink-muted">
	{#each roles as r (r)}<div><dt class="inline font-medium">{roleInfo[r].label}:</dt> <dd class="inline">{roleInfo[r].can}</dd></div>{/each}
</dl>
