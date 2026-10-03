<script lang="ts">
// Admin → Maintenance: drift that happens outside the app (the sign-in provider's dashboard, the storage console)
// and that nothing in the app can prevent. Checks are read-only; deleting a finding is the normal single delete.
import { api, unwrap } from '$lib/api/client.ts';
import type { MissingPhoto, OrphanAccount, OrphanFile } from '$lib/api/types.ts';
import MaintenanceCheck from './MaintenanceCheck.svelte';

const accountLabel = (u: OrphanAccount) =>
	`${[u.firstName, u.lastName].filter(Boolean).join(' ') || u.displayName}${u.email ? ` · ${u.email}` : ''}`;
const fileLabel = (f: OrphanFile) => `${f.id} · ${Math.max(1, Math.round(f.bytes / 1024))} KB`;
const photoLabel = (p: MissingPhoto) => `Photo of ${p.place.name} (${p.status.toLowerCase()})`;
</script>

<div class="space-y-4">
	<MaintenanceCheck
		title="Accounts deleted at the sign-in provider"
		help="Accounts removed in the provider's own dashboard keep their name and email here. Deleting one removes that data; their places and photos stay as “Former member”."
		scan={(cursor) => unwrap(api.admin.maintenance.accounts.$get({ query: { cursor, limit: '100' } }))}
		label={accountLabel}
		remove={(u) => unwrap(api.admin.users[':id'].$delete({ param: { id: u.id } }))}
	/>
	<MaintenanceCheck
		title="Photos whose file is missing"
		help="Files deleted from the storage bucket or disk leave a broken image behind. Deleting the record removes it from the place."
		scan={(cursor) => unwrap(api.admin.maintenance.photos.$get({ query: { cursor, limit: '50' } }))}
		label={photoLabel}
		remove={(p) => unwrap(api.staff.images[':id'].$delete({ param: { id: p.id } }))}
	/>
	<MaintenanceCheck
		title="Files with no photo"
		help="Files in the storage bucket that no photo refers to, from uploads or edits made outside the app. Deleting one frees the space; nothing on the site changes."
		scan={(cursor) => unwrap(api.admin.maintenance.files.$get({ query: { cursor, limit: '100' } }))}
		label={fileLabel}
		remove={(f) => unwrap(api.admin.maintenance.files.$delete({ json: { key: f.id } }))}
	/>
</div>
