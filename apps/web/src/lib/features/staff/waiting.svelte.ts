import { api, unwrap } from '$lib/api/client.ts';

/** How much waits for review in every city: the dot on the Staff tab and the counts on the review page. */
class Waiting {
	suggestions = $state(0);
	photos = $state(0);
	total = $derived(this.suggestions + this.photos);

	/** Best effort (runs in the background): a failure keeps the last known counts. */
	async refresh() {
		try {
			Object.assign(this, await unwrap(api.staff.waiting.$get()));
		} catch {}
	}
}
export const waiting = new Waiting();
