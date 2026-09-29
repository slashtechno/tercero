<script lang="ts">
// Global admin console: the owner's "no manual SQL" surface. Compact by design; grows per feature.
import { type CommunityInput, communityInputSchema, globalRoles, slugify } from '@tercero/shared';
import { api, unwrap } from '$lib/api/client.ts';
import type { AdminUser, Category, Community, Tag } from '$lib/api/types.ts';
import { me } from '$lib/auth/me.svelte.ts';
import { type FieldErrors, validateForm } from '$lib/forms/validate.ts';
import { Badge, Button, EmptyState, Field, Input, PageHeader, Select, Tabs, toasts } from '$ui';

let tab = $state('communities');
let communities = $state<Community[]>([]);
let categories = $state<Category[]>([]);
let tags = $state<Tag[]>([]);
let users = $state<AdminUser[]>([]);
let userQuery = $state('');

const refresh = async () => {
	[communities, categories, tags] = await Promise.all([
		unwrap(api.public.communities.$get()),
		unwrap(api.public.categories.$get()),
		unwrap(api.public.tags.$get()),
	]);
};
$effect(() => {
	if (me.principal?.globalRole === 'ADMIN') refresh();
});
$effect(() => {
	if (tab === 'users')
		unwrap(api.admin.users.$get({ query: { q: userQuery || undefined } })).then((u) => (users = u));
});

// -- communities
let cName = $state('');
let cLat = $state('');
let cLng = $state('');
let cErrors = $state<FieldErrors>({});
async function createCommunity(e: SubmitEvent) {
	e.preventDefault();
	const r = validateForm(communityInputSchema, {
		slug: slugify(cName),
		name: cName,
		center: { lat: cLat, lng: cLng },
	});
	if (r.errors) {
		cErrors = r.errors;
		return;
	}
	await unwrap(api.admin.communities.$post({ json: r.data as CommunityInput }));
	toasts.push('success', 'Community created');
	cName = cLat = cLng = '';
	refresh();
}
async function deleteCommunity(id: string) {
	if (!confirm('Delete this community? Only possible when it has no places.')) return;
	try {
		await unwrap(api.admin.communities[':id'].$delete({ param: { id } }));
		refresh();
	} catch (err) {
		toasts.push('error', err instanceof Error ? err.message : 'Failed');
	}
}

// -- taxonomy
let newCategory = $state('');
let newTag = $state('');
async function addCategory() {
	await unwrap(
		api.admin.taxonomy.categories.$put({
			json: {
				slug: slugify(newCategory),
				name: newCategory,
				icon: 'pin',
				sortOrder: categories.length,
			},
		}),
	);
	newCategory = '';
	refresh();
}
async function addTag() {
	await unwrap(api.admin.taxonomy.tags.$put({ json: { slug: slugify(newTag), name: newTag } }));
	newTag = '';
	refresh();
}
async function removeTaxonomy(kind: 'categories' | 'tags', id: string) {
	try {
		await unwrap(api.admin.taxonomy[kind][':id'].$delete({ param: { id } }));
		refresh();
	} catch (err) {
		toasts.push('error', err instanceof Error ? err.message : 'In use');
	}
}

// -- users
async function setRole(id: string, globalRole: 'MEMBER' | 'ADMIN') {
	await unwrap(api.admin.users[':id'].role.$patch({ param: { id }, json: { globalRole } }));
	toasts.push('success', 'Role updated');
}
</script>

<PageHeader title="Admin" back="/staff" />

{#if me.principal?.globalRole !== 'ADMIN'}
	<EmptyState title="Admins only" />
{:else}
	<Tabs tabs={[{ key: 'communities', label: 'Communities' }, { key: 'taxonomy', label: 'Taxonomy' }, { key: 'users', label: 'Users' }]} bind:active={tab} />

	{#if tab === 'communities'}
		<form onsubmit={createCommunity} class="mb-6 space-y-3 rounded-card border border-line bg-surface p-4">
			<Field label="Name" error={cErrors.name ?? cErrors.slug}><Input bind:value={cName} required /></Field>
			<div class="grid grid-cols-2 gap-3">
				<Field label="Center latitude" error={cErrors['center.lat']}><Input bind:value={cLat} inputmode="decimal" required /></Field>
				<Field label="Center longitude" error={cErrors['center.lng']}><Input bind:value={cLng} inputmode="decimal" required /></Field>
			</div>
			<Button type="submit" size="sm">Create community</Button>
		</form>
		<div class="grid gap-2">
			{#each communities as c (c.id)}
				<div class="flex items-center justify-between rounded-xl border border-line bg-surface px-3 py-2 text-sm">
					<span>{c.name} <span class="text-ink-muted">· {c._count.places} places</span></span>
					<div class="flex gap-2">
						<Button size="sm" variant="secondary" href="/staff/{c.id}">Queue</Button>
						<Button size="sm" variant="ghost" onclick={() => deleteCommunity(c.id)} disabled={c._count.places > 0}>Delete</Button>
					</div>
				</div>
			{/each}
		</div>
	{:else if tab === 'taxonomy'}
		<div class="grid gap-6 sm:grid-cols-2">
			<section>
				<h2 class="mb-2 font-medium">Categories</h2>
				<form onsubmit={(e) => { e.preventDefault(); addCategory(); }} class="mb-2 flex gap-2"><Input bind:value={newCategory} placeholder="New category" required /><Button size="sm" type="submit">Add</Button></form>
				{#each categories as c (c.id)}
					<div class="flex items-center justify-between py-1 text-sm"><span>{c.name}</span><button type="button" class="text-xs text-ink-muted underline" onclick={() => removeTaxonomy('categories', c.id)}>remove</button></div>
				{/each}
			</section>
			<section>
				<h2 class="mb-2 font-medium">Tags</h2>
				<form onsubmit={(e) => { e.preventDefault(); addTag(); }} class="mb-2 flex gap-2"><Input bind:value={newTag} placeholder="New tag" required /><Button size="sm" type="submit">Add</Button></form>
				{#each tags as t (t.id)}
					<div class="flex items-center justify-between py-1 text-sm"><span>{t.name} <Badge>{t._count.places}</Badge></span><button type="button" class="text-xs text-ink-muted underline" onclick={() => removeTaxonomy('tags', t.id)}>remove</button></div>
				{/each}
			</section>
		</div>
	{:else}
		<Input type="search" placeholder="Search users" bind:value={userQuery} class="mb-3" />
		<div class="grid gap-2">
			{#each users as u (u.id)}
				<div class="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3 py-2 text-sm">
					<div class="min-w-0"><p class="truncate font-medium">{u.displayName}</p><p class="truncate text-xs text-ink-muted">{u.email ?? u.authSubject} · trust {u.trustScore} · {u.memberships.length} memberships</p></div>
					<Select value={u.globalRole} options={globalRoles.map((r) => ({ value: r, label: r }))} class="w-32" onchange={(e) => setRole(u.id, e.currentTarget.value as 'MEMBER' | 'ADMIN')} />
				</div>
			{/each}
		</div>
		<p class="mt-4 text-xs text-ink-muted">Community roles (moderator/admin) are managed per community by its admins via the members API; a UI for that lives in the staff area's community settings (see docs/features/communities.md).</p>
	{/if}
{/if}
