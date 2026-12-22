import { errorMessage } from './client.ts';

/**
 * One thing a page loads (the sibling of `Paged`, which is for lists). Draw it with `$ui/LoadedView`. An answer to an
 * older request is dropped, so a slow one never overwrites a newer one.
 */
export class Loaded<T> {
	value = $state.raw<T | null>(null);
	/** Set when loading failed and there is nothing to show; cleared by the next reload. */
	error = $state<string | null>(null);
	#run = 0;
	#fetch: () => Promise<T>;

	constructor(fetch: () => Promise<T>) {
		this.#fetch = fetch;
	}

	/** Forgets the value and drops a request in flight (the page now shows something else). */
	reset() {
		this.#run++;
		this.value = null;
		this.error = null;
	}

	/** The current value stays visible until the new one arrives, and also when that fails (the layout shows a toast). */
	async reload() {
		const run = ++this.#run;
		this.error = null;
		try {
			const value = await this.#fetch();
			if (run === this.#run) this.value = value;
		} catch (err) {
			if (run !== this.#run) return;
			if (this.value !== null) throw err;
			this.error = errorMessage(err, 'Could not load');
		}
	}
}
