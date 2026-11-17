import type { Store } from 'hono-rate-limiter';
import { postgresStore } from './providers/postgres.ts';

/**
 * Wraps a store so that when it fails the request goes through (a count of 1) instead of failing: an outage of the
 * counter must not take the API down.
 */
export function failOpen(store: Store): Store {
	const guard = async <T>(run: () => Promise<T> | T, fallback: T): Promise<T> => {
		try {
			return await run();
		} catch (err) {
			console.warn('Rate limit store failed; letting the request through.', err);
			return fallback;
		}
	};
	return {
		init: (options) => store.init?.(options),
		increment: (key) =>
			guard(() => store.increment(key), { totalHits: 1, resetTime: new Date(Date.now() + 60_000) }),
		decrement: (key) => guard(() => store.decrement(key), undefined),
		resetKey: (key) => guard(() => store.resetKey(key), undefined),
	};
}

/**
 * The store for one limiter. Callers import this, never a provider. One store per limiter: each keeps its own window
 * length, and the limiter's `name` (in the key) keeps their counts apart.
 */
export function createRateLimitStore(): Store {
	return failOpen(postgresStore());
}
