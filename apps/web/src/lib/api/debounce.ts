import { untrack } from 'svelte';

/**
 * Runs `run` once `ms` after `read()` last changed. Call it as the body of an `$effect`: only `read` is tracked, and
 * the returned cleanup cancels a run that a newer change has replaced.
 *   $effect(() => debounced(() => query, (q) => search(q)));
 */
export function debounced<T>(read: () => T, run: (value: T) => void, ms = 250) {
	const value = read();
	const timer = setTimeout(() => untrack(() => run(value)), ms);
	return () => clearTimeout(timer);
}
