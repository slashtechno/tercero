<script lang="ts">
// Admin → People: find a person. Everything about them, and every action, is on their own page.
import { roleInfo, roles } from '@tercero/shared';
import { page } from '$app/state';
import { recordText } from '$features/suggestions/record.ts';
import { api, unwrap } from '$lib/api/client.ts';
import { debouncedReload, Paged } from '$lib/api/paged.svelte.ts';
import type { AdminUser } from '$lib/api/types.ts';
import { timeAgo } from '$lib/format/time.ts';
import { setUrlParam, urlText } from '$lib/url/params.svelte.ts';
import { Badge, Input, ListRow, PagedList, Select } from '$ui';
import { fullName } from './full-name.ts';

const search = urlText('q');
const role = $derived(roles.find((r) => r === page.url.searchParams.get('role')));
const users = new Paged<AdminUser>((cursor) =>
	unwrap(api.admin.users.$get({ query: { q: search.value || undefined, role, cursor } })),
);
$effect(() => debouncedReload(users, () => `${role} ${search.value}`));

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

<div class="mb-3 grid gap-2 sm:grid-cols-[1fr_10rem]">
	<Input type="search" placeholder="Search by name or email" aria-label="Search people" bind:value={search.value} />
	<Select bind:value={() => role ?? '', (v) => setUrlParam('role', v)} options={roles.map((r) => ({ value: r, label: roleInfo[r].label }))} placeholder="Any role" aria-label="Role" />
</div>
<PagedList list={users} divided empty={{ title: 'No one matches', body: 'Try part of a name or email address.' }} errorTitle="Couldn't load people">
	{#snippet row(u)}
		<ListRow href="/admin/users/{u.id}" detail={about(u)} arrow>
			{#snippet title()}{fullName(u)}{#if u.email}{' '}<span class="font-normal text-ink-muted">· {u.email}</span>{/if}{/snippet}
			{#snippet end()}{#if u.deletedAt}<Badge>Deleted</Badge>{:else if u.role !== 'MEMBER'}<Badge tone="brand">{roleInfo[u.role].label}</Badge>{/if}{/snippet}
		</ListRow>
	{/snippet}
</PagedList>
