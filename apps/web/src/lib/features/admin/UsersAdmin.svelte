<script lang="ts">
import { type Role, roleInfo, roles } from '@tercero/shared';
import { untrack } from 'svelte';
import { api, unwrap } from '$lib/api/client.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { AdminUser } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { Button, Input, LoadMore, Select, toasts } from '$ui';

let q = $state('');
const users = new Paged<AdminUser>((cursor) =>
	unwrap(api.admin.users.$get({ query: { q: q || undefined, cursor } })),
);
// Debounced search; reset() drops the old query's cursor and any response still in flight.
$effect(() => {
	void q;
	untrack(() => users.reset());
	const t = setTimeout(() => users.reload(), 250);
	return () => clearTimeout(t);
});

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
			`Delete ${u.displayName}'s account?\n\nTheir personal data is removed and they are signed out for good. Their contributions stay, credited to “Former member”.${self}`,
		)
	)
		return;
	await unwrap(api.admin.users[':id'].$delete({ param: { id: u.id } }));
	users.items = users.items.filter((x) => x.id !== u.id);
	toasts.push('success', 'Account deleted');
}
</script>

<Input type="search" placeholder="Search users" bind:value={q} class="mb-3" />
<ul class="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
	{#each users.items as u (u.id)}
		<li class="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 p-3 text-sm">
			<div class="min-w-0 flex-1 basis-48"><p class="truncate font-medium">{[u.firstName, u.lastName].filter(Boolean).join(' ') || u.displayName} <span class="font-normal text-ink-muted">· public: {u.displayName}{u.publicCredit ? '' : ' (anonymous)'}</span></p><p class="truncate text-xs text-ink-muted">{u.email ?? u.authSubject} · trust {u.trustScore} · follows {u._count.follows}</p></div>
			<div class="flex shrink-0 items-center gap-2">
			<Select value={u.role} options={roles.map((r) => ({ value: r, label: roleInfo[r].label }))} class="w-36" onchange={(e) => setRole(u, e.currentTarget.value as Role, e.currentTarget)} />
			<Button variant="danger" size="sm" onclick={() => remove(u)} aria-label="Delete {u.displayName}'s account">Delete</Button>
			</div>
		</li>
	{/each}
</ul>
<LoadMore hasMore={users.hasMore} busy={users.busy} onclick={() => users.more()} />
<dl class="mt-4 space-y-1 text-xs text-ink-muted">
	{#each roles as r (r)}<div><dt class="inline font-medium">{roleInfo[r].label}:</dt> <dd class="inline">{roleInfo[r].can}</dd></div>{/each}
</dl>
