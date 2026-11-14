import { goto } from '$app/navigation';
import { page } from '$app/state';
import { debounced } from '$lib/api/debounce.ts';

const keep = { replaceState: true, keepFocus: true, noScroll: true } as const;

/** Sets one query parameter on the current page, or removes it when `value` is empty. No new history entry. */
export function setUrlParam(key: string, value: string) {
	const url = new URL(page.url);
	if (value) url.searchParams.set(key, value);
	else url.searchParams.delete(key);
	goto(url, keep);
}

/**
 * Filter state that lives in the URL. Typing updates the URL 250 ms later, and a URL change from outside (a nav
 * tab, back and forward) re-seeds the state. `read` turns the query into state; `write` turns state back into a query.
 * Call it while a component starts up: it sets up two effects.
 */
export function urlState<T extends object>(
	read: (query: URLSearchParams) => T,
	write: (state: T) => URLSearchParams,
): T {
	const state = $state(read(page.url.searchParams));
	let synced = page.url.searchParams.toString();
	$effect(() => {
		const current = page.url.searchParams.toString();
		if (current === synced) return;
		synced = current;
		Object.assign(state, read(page.url.searchParams));
	});
	$effect(() =>
		debounced(
			() => write(state).toString(),
			(next) => {
				if (next === synced) return;
				synced = next;
				goto(`?${next}`, keep);
			},
		),
	);
	return state;
}
