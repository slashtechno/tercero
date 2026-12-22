<script lang="ts">
// Admin console: the owner's "no manual SQL" surface. Each tab is a component in $features/admin and loads its own data.
import CommunitiesAdmin from '$features/admin/CommunitiesAdmin.svelte';
import MaintenanceAdmin from '$features/admin/MaintenanceAdmin.svelte';
import TaxonomyAdmin from '$features/admin/TaxonomyAdmin.svelte';
import UsersAdmin from '$features/admin/UsersAdmin.svelte';
import { RequireRole } from '$lib/auth';
import { urlTab } from '$lib/url/params.svelte.ts';
import { PageHeader, Tabs } from '$ui';

const tabs = urlTab('communities');
</script>

<PageHeader title="Admin" subtitle="Communities, categories, people and upkeep" back="/staff" />

<RequireRole role="ADMIN" action="manage the app" denied={{ title: 'Admins only' }}>
	<Tabs tabs={[{ key: 'communities', label: 'Communities' }, { key: 'taxonomy', label: 'Categories and tags' }, { key: 'users', label: 'Users' }, { key: 'maintenance', label: 'Maintenance' }]} bind:active={tabs.active}>
	{#if tabs.active === 'maintenance'}<MaintenanceAdmin />
	{:else if tabs.active === 'users'}<UsersAdmin />
	{:else if tabs.active === 'taxonomy'}<TaxonomyAdmin />
	{:else}<CommunitiesAdmin />{/if}
	</Tabs>
</RequireRole>
