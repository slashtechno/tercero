<script lang="ts">
// Admin → Maintenance: drift that happens outside the app (the sign-in provider's dashboard, the storage console)
// and that nothing in the app can prevent. Checks are read-only; deleting a finding is the normal single delete.
import { api, unwrap } from '$lib/api/client.ts';
import type { MissingPhoto, OrphanAccount, OrphanFile } from '$lib/api/types.ts';
import { fullName } from './full-name.ts';
import MaintenanceCheck from './MaintenanceCheck.svelte';

const accountLabel = (u: OrphanAccount) => `${fullName(u)}${u.email ? ` · ${u.email}` : ''}`;
const fileLabel = (f: OrphanFile) => `${f.id} · ${Math.max(1, Math.round(f.bytes / 1024))} KB`;
const photoLabel = (p: MissingPhoto) => `Photo of ${p.place.name} (${p.status.toLowerCase()})`;
</script>

<div class="space-y-4">
	<MaintenanceCheck
		title="Accounts that can no longer sign in"
		help="Usually people who deleted their account on the sign-in provider's screen. If you just changed provider, leave them: people get their account back when they sign in with the same email. Deleting one removes the name and email for good. Places and photos stay."
		noun="account"
		scan={(cursor) => unwrap(api.admin.maintenance.accounts.$get({ query: { cursor, limit: '100' } }))}
		label={accountLabel}
		remove={(u) => unwrap(api.admin.users[':id'].$delete({ param: { id: u.id } }))}
	/>
	<MaintenanceCheck
		title="Broken photos"
		help="The image file is gone, so the photo can't load on its place page."
		noun="photo"
		scan={(cursor) => unwrap(api.admin.maintenance.photos.$get({ query: { cursor, limit: '50' } }))}
		label={photoLabel}
		remove={(p) => unwrap(api.staff.images[':id'].$delete({ param: { id: p.id } }))}
	/>
	<MaintenanceCheck
		title="Unused files"
		help="No photo uses these files. Deleting them frees space and changes nothing on the site."
		noun="file"
		scan={(cursor) => unwrap(api.admin.maintenance.files.$get({ query: { cursor, limit: '100' } }))}
		label={fileLabel}
		remove={(f) => unwrap(api.admin.maintenance.files.$delete({ json: { key: f.id } }))}
	/>
</div>
