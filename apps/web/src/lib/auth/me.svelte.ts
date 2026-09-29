import type { Principal } from '@tercero/authz';
import { api, unwrap } from '$lib/api/client.ts';
import { session } from './session.svelte.ts';

/** The API's view of the signed-in user (internal id, roles). Loaded once per sign-in. */
class Me {
	principal = $state<Principal | null>(null);
	loading = $state(false);

	async refresh() {
		if (!session.signedIn) {
			this.principal = null;
			return;
		}
		this.loading = true;
		try {
			const data = await unwrap(api.me.$get());
			this.principal = data.principal;
		} finally {
			this.loading = false;
		}
	}
}

export const me = new Me();
