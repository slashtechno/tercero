<script lang="ts">
// Admin console: the owner's "no manual SQL" surface. Each tab is a component in $features/admin and loads its own data.
import CommunitiesAdmin from '$features/admin/CommunitiesAdmin.svelte';
import MaintenanceAdmin from '$features/admin/MaintenanceAdmin.svelte';
import UsersAdmin from '$features/admin/UsersAdmin.svelte';
import { urlTab } from '$lib/url/params.svelte.ts';
import { PageHeader, Tabs } from '$ui';

const tabs = urlTab('communities');
</script>

<PageHeader title="Admin" back="/staff" />

	<Tabs tabs={[{ key: 'communities', label: 'Cities' }, { key: 'users', label: 'People' }, { key: 'maintenance', label: 'Maintenance' }]} bind:active={tabs.active}>
	{#if tabs.active === 'maintenance'}<MaintenanceAdmin />
	{:else if tabs.active === 'users'}<UsersAdmin />
	{:else}<CommunitiesAdmin />{/if}
	</Tabs>
