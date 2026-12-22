import { untrack } from 'svelte';
import { errorMessage } from './client.ts';
import { debounced } from './debounce.ts';

// A cursor-paged list: first page via reload(), further pages appended by more().
// Responses from a superseded reload/reset are dropped, so a slow old request never overwrites a newer one.
export type Page<T> = { items: T[]; nextCursor: string | null };

export class Paged<T> {
	items = $state<T[]>([]);
	nextCursor = $state<string | null>(null);
	/** True while a first page is loading (initially and on reload). */
	loading = $state(false);
	/** True while an extra page is loading. */
	busy = $state(false);
	/** Set when a first page failed to load and there is nothing to show; cleared by the next reload. */
	error = $state<string | null>(null);
	#run = 0;
	#fetchPage: (cursor?: string) => Promise<Page<T>>;

	constructor(fetchPage: (cursor?: string) => Promise<Page<T>>, initial?: Page<T>) {
		this.#fetchPage = fetchPage;
		if (initial) this.set(initial);
	}

	get hasMore() {
		return this.nextCursor !== null;
	}

	/** Replaces the list with an already-fetched first page (for example from a route load). */
	set(page: Page<T>) {
		this.#run++;
		this.items = page.items;
		this.nextCursor = page.nextCursor;
		this.loading = false;
		this.busy = false;
		this.error = null;
	}

	/** Empties the list and drops any request in flight (sign-out, or a filter that changed). */
	reset() {
		this.set({ items: [], nextCursor: null });
	}

	/** Fetches the first page. Current items stay visible until it arrives, and also when that fails (the layout shows a toast). */
	async reload() {
		const run = ++this.#run;
		this.loading = true;
		this.busy = false;
		this.error = null;
		try {
			const page = await this.#fetchPage();
			if (run !== this.#run) return;
			this.items = page.items;
			this.nextCursor = page.nextCursor;
		} catch (e) {
			if (run !== this.#run) return;
			if (this.items.length) throw e;
			this.error = errorMessage(e, 'Could not load');
		} finally {
			if (run === this.#run) this.loading = false;
		}
	}

	/** Appends the next page. Failures propagate (the layout shows a toast). */
	async more() {
		const cursor = this.nextCursor;
		if (!cursor || this.busy || this.loading) return;
		const run = this.#run;
		this.busy = true;
		try {
			const page = await this.#fetchPage(cursor);
			if (run !== this.#run) return;
			this.items = [...this.items, ...page.items];
			this.nextCursor = page.nextCursor;
		} finally {
			if (run === this.#run) this.busy = false;
		}
	}
}

/**
 * Search as you type: empties `list` at once, then reloads it 250 ms after `read()` last changed. `reset()` also drops
 * any response still in flight for the old query. Use as the body of an `$effect`:
 *   $effect(() => debouncedReload(users, () => q));
 */
export function debouncedReload<T>(list: Paged<T>, read: () => unknown) {
	read();
	// The first load starts at once; only later changes (typing) wait.
	const first = !started.has(list);
	started.add(list);
	untrack(() => {
		list.reset();
		list.loading = true;
	});
	return debounced(read, () => list.reload(), first ? 0 : undefined);
}
const started = new WeakSet<Paged<unknown>>();
