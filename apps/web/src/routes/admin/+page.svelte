<script lang="ts">
// Admin console: the owner's "no manual SQL" surface. Each tab is a component in $features/admin.
import { hasRole } from '@tercero/authz';
import CommunitiesAdmin from '$features/admin/CommunitiesAdmin.svelte';
import MaintenanceAdmin from '$features/admin/MaintenanceAdmin.svelte';
import TaxonomyAdmin from '$features/admin/TaxonomyAdmin.svelte';
import UsersAdmin from '$features/admin/UsersAdmin.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import type { Category, Community, Tag } from '$lib/api/types.ts';
import { SignInPrompt, session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { EmptyState, PageHeader, Spinner, Tabs } from '$ui';

let tab = $state('communities');
let communities = $state<Community[]>([]);
let categories = $state<Category[]>([]);
let tags = $state<Tag[]>([]);

const refresh = async () => {
	[communities, categories, tags] = await Promise.all([
		unwrap(api.public.communities.$get()),
		unwrap(api.public.categories.$get()),
		unwrap(api.public.tags.$get()),
	]);
};
$effect(() => {
	if (hasRole(me.principal, 'ADMIN')) refresh();
});
</script>

<PageHeader title="Admin" subtitle="Communities, categories, people and upkeep" back="/staff" />

{#if session.status === 'loading' || me.loading}<Spinner />
{:else if !session.signedIn}<SignInPrompt action="manage the app" />
{:else if !hasRole(me.principal, 'ADMIN')}
	<EmptyState title="Admins only" />
{:else}
	<Tabs tabs={[{ key: 'communities', label: 'Communities' }, { key: 'taxonomy', label: 'Taxonomy' }, { key: 'users', label: 'Users' }, { key: 'maintenance', label: 'Maintenance' }]} bind:active={tab} />
	{#if tab === 'communities'}<CommunitiesAdmin {communities} onchanged={refresh} />
	{:else if tab === 'taxonomy'}<TaxonomyAdmin {categories} {tags} onchanged={refresh} />
	{:else if tab === 'maintenance'}<MaintenanceAdmin />
	{:else}<UsersAdmin />{/if}
{/if}
