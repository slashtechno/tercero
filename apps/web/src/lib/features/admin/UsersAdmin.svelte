<script lang="ts">
// Admin → People: find a person. Everything about them, and every action, is on their own page.
import { type Role, roleInfo, roles } from '@tercero/shared';
import { recordText } from '$features/suggestions/record.ts';
import { api, unwrap } from '$lib/api/client.ts';
import { debouncedReload, Paged } from '$lib/api/paged.svelte.ts';
import type { AdminUser } from '$lib/api/types.ts';
import { timeAgo } from '$lib/format/time.ts';
import { Badge, Input, ListRow, PagedList, Select } from '$ui';
import { fullName } from './full-name.ts';

let q = $state('');
let role = $state<Role | ''>('');
const users = new Paged<AdminUser>((cursor) =>
	unwrap(api.admin.users.$get({ query: { q: q || undefined, role: role || undefined, cursor } })),
);
$effect(() => debouncedReload(users, () => `${role} ${q}`));

/** Whether to trust them with more, or look into them: how their suggestions went, and whether they are still active. */
const about = (u: AdminUser) =>
	[
		u.record.approved + u.record.rejected && recordText(u.record),
		u.waiting && `${u.waiting} waiting`,
		u.lastContributedAt ? `last active ${timeAgo(u.lastContributedAt)}` : 'nothing added yet',
	]
		.filter(Boolean)
		.join(' · ');
</script>

<div class="mb-3 flex gap-2">
	<Input type="search" placeholder="Search by name or email" aria-label="Search people" bind:value={q} />
	<Select bind:value={role} options={roles.map((r) => ({ value: r, label: roleInfo[r].label }))} placeholder="Any role" aria-label="Role" class="w-40 shrink-0" />
</div>
<PagedList list={users} divided empty={{ title: 'No one matches', body: 'Try part of a name or email address.' }} errorTitle="Couldn't load people">
	{#snippet row(u)}
		<ListRow href="/admin/users/{u.id}" detail={about(u)} arrow>
			{#snippet title()}{fullName(u)}{#if u.email}{' '}<span class="font-normal text-ink-muted">· {u.email}</span>{/if}{/snippet}
			{#snippet end()}{#if u.deletedAt}<Badge>Deleted</Badge>{:else if u.role !== 'MEMBER'}<Badge tone="brand">{roleInfo[u.role].label}</Badge>{/if}{/snippet}
		</ListRow>
	{/snippet}
</PagedList>
