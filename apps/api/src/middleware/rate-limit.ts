import type { Context } from 'hono';
import { rateLimiter } from 'hono-rate-limiter';
import { fail } from '../http/errors.ts';
import { createRateLimitStore } from '../rate-limit/store.ts';

/**
 * The caller's address, from the header the host sets. Vercel and every reverse proxy set it. When the API is exposed
 * straight to the internet, a client can fake it, so put a proxy in front that sets it.
 */
export function clientIp(c: Context): string {
	const forwarded = c.req.header('x-forwarded-for')?.split(',')[0]?.trim();
	return forwarded || c.req.header('x-real-ip') || 'unknown';
}

type Options = {
	/** Keeps this limiter's counts apart from the others. */
	name: string;
	limit: number;
	windowSeconds: number;
	/** Who is counted. */
	key: (c: Context) => string;
	/** Requests that are not counted at all. */
	skip: (c: Context) => boolean;
};

/** One limiter: answers 429 `RATE_LIMITED` with `Retry-After` once `key` passes `limit` requests in the window. */
export function rateLimit({ name, limit, windowSeconds, key, skip }: Options) {
	return rateLimiter({
		windowMs: windowSeconds * 1000,
		limit,
		standardHeaders: 'draft-7',
		keyGenerator: (c) => `${name}:${key(c)}`,
		store: createRateLimitStore(),
		skip,
		handler: (c) => {
			c.header('Retry-After', String(windowSeconds));
			return fail(c, 429, 'RATE_LIMITED', 'Too many requests. Wait a moment and try again.');
		},
	});
}
