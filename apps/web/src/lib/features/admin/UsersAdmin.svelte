<script lang="ts">
import { type Role, roleInfo, roles } from '@tercero/shared';
import { api, unwrap } from '$lib/api/client.ts';
import type { AdminUser } from '$lib/api/types.ts';
import { Input, Select, toasts } from '$ui';

let users = $state<AdminUser[]>([]);
let q = $state('');
$effect(() => {
	unwrap(api.admin.users.$get({ query: { q: q || undefined } })).then((u) => (users = u));
});

async function setRole(u: AdminUser, role: Role) {
	if (
		role !== 'MEMBER' &&
		!confirm(`Make ${u.displayName} ${roleInfo[role].label}?\n\n${roleInfo[role].can}`)
	) {
		users = [...users];
		return;
	}
	await unwrap(api.admin.users[':id'].role.$patch({ param: { id: u.id }, json: { role } }));
	toasts.push('success', 'Role updated');
}
</script>

<Input type="search" placeholder="Search users" bind:value={q} class="mb-3" />
<div class="grid gap-2">
	{#each users as u (u.id)}
		<div class="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3 py-2 text-sm">
			<div class="min-w-0"><p class="truncate font-medium">{[u.firstName, u.lastName].filter(Boolean).join(' ') || u.displayName} <span class="font-normal text-ink-muted">· public: {u.displayName}{u.publicCredit ? '' : ' (anonymous)'}</span></p><p class="truncate text-xs text-ink-muted">{u.email ?? u.authSubject} · trust {u.trustScore} · follows {u._count.follows}</p></div>
			<Select value={u.role} options={roles.map((r) => ({ value: r, label: roleInfo[r].label }))} class="w-36" onchange={(e) => setRole(u, e.currentTarget.value as Role)} />
		</div>
	{/each}
</div>
<dl class="mt-4 space-y-1 text-xs text-ink-muted">
	{#each roles as r (r)}<div><dt class="inline font-medium">{roleInfo[r].label}:</dt> <dd class="inline">{roleInfo[r].can}</dd></div>{/each}
</dl>
