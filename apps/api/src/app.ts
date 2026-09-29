import { Hono } from 'hono';
import { logger } from 'hono/logger';
import { env } from './env.ts';
import type { AppEnv } from './http/context.ts';
import { onError } from './http/errors.ts';
import { attachContext } from './middleware/context.ts';
import { corsMiddleware } from './middleware/cors.ts';
import { adminTier } from './tiers/admin.ts';
import { memberTier } from './tiers/member.ts';
import { publicTier } from './tiers/public.ts';
import { staffTier } from './tiers/staff.ts';

/**
 * The whole API is four tiers. A route that is not under one of these prefixes does not exist
 * (see tiers.test.ts). Auth gating happens in the tier, never in individual handlers.
 */
export const app = new Hono<AppEnv>()
	.use(corsMiddleware)
	.use(attachContext)
	.route('/public', publicTier)
	.route('/me', memberTier)
	.route('/staff', staffTier)
	.route('/admin', adminTier);

if (env.NODE_ENV !== 'test') app.use(logger());
app.onError(onError);
app.notFound((c) =>
	c.json(
		{ error: { code: 'NOT_FOUND', message: `No route for ${c.req.method} ${c.req.path}` } },
		404,
	),
);

/** Imported by the web app for Hono RPC (`hc<AppType>`). Type-only: no server code ships to the client. */
export type AppType = typeof app;
