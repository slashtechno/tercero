<script lang="ts">
// Community admins manage who moderates this community. Global admins can do it anywhere.
import { communityRoles } from '@tercero/shared';
import { page } from '$app/state';
import type { Api, Data } from '$lib/api/client.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { Button, EmptyState, Input, PageHeader, Select, Spinner, toasts } from '$ui';
import { staffFor } from '../queue.svelte.ts';

type Member = Data<Api['staff']['communities'][':communityId']['members']['$get']>[number];
type Found = Data<Api['staff']['communities'][':communityId']['members']['search']['$get']>[number];

const communityId = $derived(page.params.communityId ?? '');
const staff = $derived(staffFor(communityId));
const roleOptions = communityRoles.map((r) => ({ value: r, label: r.toLowerCase() }));

let members = $state<Member[] | null>(null);
let q = $state('');
let found = $state<Found[]>([]);

const reload = async () => (members = await staff.members());
$effect(() => {
	reload();
});
$effect(() => {
	if (q.trim().length < 2) {
		found = [];
		return;
	}
	staff
		.searchUsers(q)
		.then((r) => (found = r.filter((u) => !members?.some((m) => m.userId === u.id))));
});

async function setRole(userId: string, role: 'MEMBER' | 'MODERATOR' | 'ADMIN') {
	await staff.setMember(userId, role);
	toasts.push('success', 'Updated');
	q = '';
	await reload();
}
async function remove(userId: string) {
	if (userId === me.principal?.userId && !confirm('Remove yourself from this community’s staff?'))
		return;
	await staff.removeMember(userId);
	await reload();
}
</script>

<PageHeader title="Members & roles" back="/staff/{communityId}" />

<div class="mb-6 space-y-2">
	<Input type="search" placeholder="Add someone: search by name or email" bind:value={q} />
	{#each found as u (u.id)}
		<div class="flex items-center justify-between rounded-xl border border-line bg-surface px-3 py-2 text-sm">
			<span class="truncate">{u.displayName} <span class="text-ink-muted">{u.email ?? ''}</span></span>
			<Button size="sm" variant="secondary" onclick={() => setRole(u.id, 'MODERATOR')}>Add as moderator</Button>
		</div>
	{/each}
</div>

{#if !members}<Spinner />
{:else if members.length === 0}<EmptyState title="No members with roles yet" body="Search above to add a moderator." />
{:else}
	<div class="grid gap-2">
		{#each members as m (m.id)}
			<div class="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3 py-2 text-sm">
				<div class="min-w-0"><p class="truncate font-medium">{m.user.displayName}</p><p class="truncate text-xs text-ink-muted">{m.user.email ?? ''}</p></div>
				<div class="flex items-center gap-2">
					<Select value={m.role} options={roleOptions} class="w-32" onchange={(e) => setRole(m.userId, e.currentTarget.value as 'MEMBER' | 'MODERATOR' | 'ADMIN')} />
					<button type="button" class="text-xs text-ink-muted underline" onclick={() => remove(m.userId)}>remove</button>
				</div>
			</div>
		{/each}
	</div>
{/if}
