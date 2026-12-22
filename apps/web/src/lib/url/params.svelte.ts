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
 * The text of a search box, kept in the URL so Back returns to the same results. Typing updates the URL 250 ms later.
 * Call it while a component starts up: it sets up an effect.
 */
export function urlText(key: string) {
	let value = $state(page.url.searchParams.get(key) ?? '');
	$effect(() =>
		debounced(
			() => value,
			(next) => {
				if (next !== (page.url.searchParams.get(key) ?? '')) setUrlParam(key, next);
			},
		),
	);
	return {
		get value() {
			return value;
		},
		set value(next: string) {
			value = next;
		},
	};
}

/** The active tab, kept in the URL as `?tab=`, so Back returns to it. `first` is the default and stays out of the URL. */
export function urlTab(first: string) {
	return {
		get active() {
			return page.url.searchParams.get('tab') ?? first;
		},
		set active(tab: string) {
			setUrlParam('tab', tab === first ? '' : tab);
		},
	};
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
	// Both sides are compared in canonical form (what `write` makes of the state). A link with extra or reordered
	// parameters then counts as in sync and is left alone until the person changes a filter.
	let synced = write(state).toString();
	$effect(() => {
		const incoming = read(page.url.searchParams);
		const current = write(incoming).toString();
		if (current === synced) return;
		synced = current;
		Object.assign(state, incoming);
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
