import { getDb, rateLimitsRepo } from '@tercero/db';
import type { Store } from 'hono-rate-limiter';

/**
 * Counts in the app's own Postgres: no extra service, and every serverless instance sees the same counts.
 * To use Redis or Valkey instead, write `providers/redis.ts` with the same `Store` shape and pick it in `../store.ts`.
 */
export function postgresStore(): Store {
	let windowSeconds = 60;
	const repo = rateLimitsRepo(getDb());
	return {
		// The limiter passes its settings here once, before the first request.
		init: (options) => {
			windowSeconds = Math.ceil(options.windowMs / 1000);
		},
		increment: async (key) => {
			const { hits, resetAt } = await repo.hit(key, windowSeconds);
			return { totalHits: hits, resetTime: resetAt };
		},
		decrement: (key) => repo.undo(key),
		resetKey: (key) => repo.reset(key),
	};
}
