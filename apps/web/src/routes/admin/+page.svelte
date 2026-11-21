<script lang="ts">
// Admin console: the owner's "no manual SQL" surface. Each tab is a component in $features/admin.
import { hasRole } from '@tercero/authz';
import CommunitiesAdmin from '$features/admin/CommunitiesAdmin.svelte';
import MaintenanceAdmin from '$features/admin/MaintenanceAdmin.svelte';
import TaxonomyAdmin from '$features/admin/TaxonomyAdmin.svelte';
import UsersAdmin from '$features/admin/UsersAdmin.svelte';
import { api, unwrap } from '$lib/api/client.ts';
import type { Category, Community, Tag } from '$lib/api/types.ts';
import { RequireRole } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { Button, EmptyState, Loading, PageHeader, Tabs, toasts } from '$ui';

let tab = $state('communities');
let communities = $state<Community[]>([]);
let categories = $state<Category[]>([]);
let tags = $state<Tag[]>([]);

// The communities and taxonomy tabs share one fetch. The other two tabs load their own data.
let loadState = $state<'loading' | 'ready' | 'failed'>('loading');

const refresh = async () => {
	// Only the first load shows the spinner. A reload after an edit keeps the open form on screen.
	if (loadState === 'failed') loadState = 'loading';
	try {
		[communities, categories, tags] = await Promise.all([
			unwrap(api.public.communities.$get()),
			unwrap(api.public.categories.$get()),
			unwrap(api.public.tags.$get()),
		]);
		loadState = 'ready';
	} catch (err) {
		// A failed reload after an edit keeps the data already shown.
		if (loadState === 'ready') toasts.fail(err, 'Could not refresh');
		else loadState = 'failed';
	}
};
$effect(() => {
	if (hasRole(me.principal, 'ADMIN')) refresh();
});
</script>

<PageHeader title="Admin" subtitle="Communities, categories, people and upkeep" back="/staff" />

<RequireRole role="ADMIN" action="manage the app" denied={{ title: 'Admins only' }}>
	<Tabs tabs={[{ key: 'communities', label: 'Communities' }, { key: 'taxonomy', label: 'Taxonomy' }, { key: 'users', label: 'Users' }, { key: 'maintenance', label: 'Maintenance' }]} bind:active={tab}>
	{#if tab === 'maintenance'}<MaintenanceAdmin />
	{:else if tab === 'users'}<UsersAdmin />
	{:else if loadState === 'loading'}<Loading />
	{:else if loadState === 'failed'}<EmptyState title="Couldn't load this"><Button onclick={refresh}>Retry</Button></EmptyState>
	{:else if tab === 'communities'}<CommunitiesAdmin {communities} onchanged={refresh} />
	{:else}<TaxonomyAdmin {categories} {tags} onchanged={refresh} />{/if}
	</Tabs>
</RequireRole>
