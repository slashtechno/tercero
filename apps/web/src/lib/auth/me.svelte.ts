import type { Principal } from '@tercero/authz';
import type { Api } from '$lib/api/client.ts';
import { ApiRequestError, api, type Data, isNetworkError, unwrap } from '$lib/api/client.ts';
import { toasts } from '$lib/ui/toast.svelte.ts';
import { session } from './session.svelte.ts';

type MeData = Data<Api['me']['$get']>;

/** The API's view of the signed-in user (internal id, role, follows, settings). Loaded once per sign-in. */
class Me {
	principal = $state<Principal | null>(null);
	user = $state<MeData | null>(null);
	/** True until the first refresh settles, so pages don't flash "not allowed" while loading. */
	loading = $state(true);
	/** Only the latest refresh may write, so a slow response can't outlive a sign-out. */
	private latest = 0;

	/** Ids of followed communities. */
	follows = $derived(new Set(this.user?.follows?.map((f) => f.communityId) ?? []));

	async refresh() {
		const run = ++this.latest;
		if (!session.signedIn) {
			this.set(null);
			return;
		}
		this.loading = true;
		try {
			const data = await unwrap(api.me.$get());
			if (run === this.latest) this.set(data);
		} catch (err) {
			// Behave as a plain member. Offline is already shown by the banner; API errors reach the global toast.
			if (run === this.latest) this.set(null);
			if (err instanceof ApiRequestError && err.code === 'ACCOUNT_DELETED') {
				await session.signOut();
				toasts.push('info', 'This account was deleted.');
			} else if (!isNetworkError(err)) throw err;
		}
	}

	private set(data: MeData | null) {
		this.user = data;
		this.principal = data?.principal ?? null;
		this.loading = false;
	}
}

export const me = new Me();
