<script lang="ts">
// Admin → Users: find a person. Everything about them, and every action, is on their own page.
import { type Role, roleInfo, roles } from '@tercero/shared';
import { api, unwrap } from '$lib/api/client.ts';
import { debouncedReload, Paged } from '$lib/api/paged.svelte.ts';
import type { AdminUser } from '$lib/api/types.ts';
import { plural } from '$lib/format/text.ts';
import { Badge, Input, ListRow, PagedList, Select } from '$ui';
import { fullName } from './full-name.ts';

let q = $state('');
let role = $state<Role | ''>('');
const users = new Paged<AdminUser>((cursor) =>
	unwrap(api.admin.users.$get({ query: { q: q || undefined, role: role || undefined, cursor } })),
);
$effect(() => debouncedReload(users, () => `${role} ${q}`));

const did = (u: AdminUser) =>
	[
		u._count.suggestions && plural(u._count.suggestions, 'suggestion'),
		u._count.createdPlaces && plural(u._count.createdPlaces, 'place'),
		u._count.images && plural(u._count.images, 'photo'),
	]
		.filter(Boolean)
		.join(' · ') || 'No contributions';
</script>

<div class="mb-3 flex gap-2">
	<Input type="search" placeholder="Search by name or email" aria-label="Search users" bind:value={q} />
	<Select bind:value={role} options={roles.map((r) => ({ value: r, label: roleInfo[r].label }))} placeholder="Any role" aria-label="Role" class="w-40 shrink-0" />
</div>
<PagedList list={users} divided empty={{ title: 'No matching users' }} errorTitle="Couldn't load users">
	{#snippet row(u)}
		<ListRow href="/admin/users/{u.id}" detail={did(u)} arrow>
			{#snippet title()}{fullName(u)}{#if u.email}{' '}<span class="font-normal text-ink-muted">· {u.email}</span>{/if}{/snippet}
			{#snippet end()}{#if u.deletedAt}<Badge>deleted</Badge>{:else if u.role !== 'MEMBER'}<Badge tone="brand">{roleInfo[u.role].label}</Badge>{/if}{/snippet}
		</ListRow>
	{/snippet}
</PagedList>
<dl class="mt-4 space-y-1 text-xs text-ink-muted">
	{#each roles as r (r)}<div><dt class="inline font-medium">{roleInfo[r].label}:</dt> <dd class="inline">{roleInfo[r].can}</dd></div>{/each}
</dl>
