import { imageLimits } from '@tercero/shared';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { logger } from 'hono/logger';
import { secureHeaders } from 'hono/secure-headers';
import { env } from './env.ts';
import type { AppEnv } from './http/context.ts';
import { fail, onError } from './http/errors.ts';
import { attachContext, verifyToken } from './middleware/context.ts';
import { corsMiddleware } from './middleware/cors.ts';
import { limits } from './middleware/limits.ts';
import { adminTier } from './tiers/admin.ts';
import { memberTier } from './tiers/member.ts';
import { publicTier } from './tiers/public.ts';
import { staffTier } from './tiers/staff.ts';

// Without the query: it can hold a search, or about where someone is.
const requestLog = logger((line, ...rest) => console.log(line.replace(/\?\S*/, ''), ...rest));

/**
 * The whole API is four tiers. A route that is not under one of these prefixes does not exist
 * (see tiers.test.ts). Auth gating happens in the tier, never in individual handlers.
 * Middleware must come before the routes: Hono skips middleware registered after a matching route.
 */
export const app = new Hono<AppEnv>()
	.use((c, next) => (env.NODE_ENV === 'test' ? next() : requestLog(c, next)))
	.use(corsMiddleware)
	// Images are loaded cross-origin by the web app, so resources must stay embeddable from other origins.
	.use(secureHeaders({ crossOriginResourcePolicy: 'cross-origin' }))
	// The largest legitimate body is one photo upload (multipart overhead included).
	.use(
		bodyLimit({
			maxSize: imageLimits.maxBytes + 64 * 1024,
			onError: (c) => fail(c, 413, 'TOO_LARGE', 'Request is too large'),
		}),
	)
	// Limits sit between the token check and the database read: a flood is turned away before it costs a query.
	.use(verifyToken)
	.use(...limits)
	.use(attachContext)
	.route('/public', publicTier)
	.route('/me', memberTier)
	.route('/staff', staffTier)
	.route('/admin', adminTier);

app.onError(onError);
app.notFound((c) =>
	c.json(
		{ error: { code: 'NOT_FOUND', message: `No route for ${c.req.method} ${c.req.path}` } },
		404,
	),
);

/** Imported by the web app for Hono RPC (`hc<AppType>`). Type-only: no server code ships to the client. */
export type AppType = typeof app;
