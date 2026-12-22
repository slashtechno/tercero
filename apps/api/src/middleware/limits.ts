import { type RateLimitScope, rateLimitScopes, rateLimits } from '@tercero/shared';
import type { Context } from 'hono';
import { env } from '../env.ts';
import { clientIp, rateLimit } from './rate-limit.ts';

/**
 * Applies every rule in `packages/shared/src/registries/rate-limits.ts`. The numbers live there. This file only says
 * who is counted and which requests a scope covers.
 */

/** The same shape for every account, whatever the sign-in provider. */
function accountKey(c: Context) {
	const subject = c.get('subject');
	return subject ? `${subject.provider}:${subject.subject}` : clientIp(c);
}

const keyBy = { ip: clientIp, account: accountKey };

const isWrite = (c: Context) => !['GET', 'HEAD', 'OPTIONS'].includes(c.req.method);

const appliesTo: Record<RateLimitScope, (c: Context) => boolean> = {
	'signed-out': (c) => !c.get('subject'),
	'signed-in': (c) => Boolean(c.get('subject')),
	'signed-in-writes': (c) => Boolean(c.get('subject')) && isWrite(c),
};

/**
 * One middleware per rule. They run after the token check and before the caller is read from the database, so a
 * flood is turned away before it costs a query. Tests skip them (`middleware/rate-limit.test.ts` tests a limiter).
 */
export const limits = rateLimits.map((rule) =>
	rateLimit({
		name: rule.name,
		limit: rule.limit,
		windowSeconds: rule.windowSeconds,
		key: keyBy[rateLimitScopes[rule.scope].by],
		skip: (c) => env.NODE_ENV === 'test' || !appliesTo[rule.scope](c),
	}),
);
