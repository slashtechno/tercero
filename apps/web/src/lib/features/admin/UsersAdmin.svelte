<script lang="ts">
import { type Role, roleInfo, roles } from '@tercero/shared';
import { api, unwrap } from '$lib/api/client.ts';
import type { AdminUser } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { Input, Select, toasts } from '$ui';

let users = $state<AdminUser[]>([]);
let q = $state('');
const load = async (query: string) => {
	const found = await unwrap(api.admin.users.$get({ query: { q: query || undefined } }));
	if (query === q) users = found; // drop responses for an older search
};
$effect(() => {
	const query = q;
	const t = setTimeout(() => load(query), 250);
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
</script>

<Input type="search" placeholder="Search users" bind:value={q} class="mb-3" />
<div class="grid gap-2">
	{#each users as u (u.id)}
		<div class="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3 py-2 text-sm">
			<div class="min-w-0"><p class="truncate font-medium">{[u.firstName, u.lastName].filter(Boolean).join(' ') || u.displayName} <span class="font-normal text-ink-muted">· public: {u.displayName}{u.publicCredit ? '' : ' (anonymous)'}</span></p><p class="truncate text-xs text-ink-muted">{u.email ?? u.authSubject} · trust {u.trustScore} · follows {u._count.follows}</p></div>
			<Select value={u.role} options={roles.map((r) => ({ value: r, label: roleInfo[r].label }))} class="w-36" onchange={(e) => setRole(u, e.currentTarget.value as Role, e.currentTarget)} />
		</div>
	{/each}
</div>
<dl class="mt-4 space-y-1 text-xs text-ink-muted">
	{#each roles as r (r)}<div><dt class="inline font-medium">{roleInfo[r].label}:</dt> <dd class="inline">{roleInfo[r].can}</dd></div>{/each}
</dl>
