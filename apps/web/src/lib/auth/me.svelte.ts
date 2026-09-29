import type { Principal } from '@tercero/authz';
import type { Api } from '$lib/api/client.ts';
import { api, type Data, unwrap } from '$lib/api/client.ts';
import { session } from './session.svelte.ts';

type MeData = Data<Api['me']['$get']>;

/** The API's view of the signed-in user (internal id, role, follows, settings). Loaded once per sign-in. */
class Me {
	principal = $state<Principal | null>(null);
	user = $state<MeData | null>(null);
	loading = $state(false);

	/** Ids of followed communities. */
	follows = $derived(new Set(this.user?.follows?.map((f) => f.communityId) ?? []));

	async refresh() {
		if (!session.signedIn) {
			this.principal = null;
			this.user = null;
			return;
		}
		this.loading = true;
		try {
			const data = await unwrap(api.me.$get());
			this.user = data;
			this.principal = data.principal;
		} finally {
			this.loading = false;
		}
	}
}

export const me = new Me();
