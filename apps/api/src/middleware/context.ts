import { createCtx, resolveCaller } from '@tercero/core';
import { createMiddleware } from 'hono/factory';
import { apiUrl, isMcp, MCP_PATH } from '../http/api-url.ts';
import type { AppEnv } from '../http/context.ts';

const ctx = createCtx();
export const auth = ctx.auth;

/**
 * Checks the sign-in token and records who it names. No database read yet, so the rate limits can run before one:
 * a flood is turned away before it costs a query. A connected AI app's token works for the MCP address and nowhere else, so
 * such an app can never approve or delete anything.
 */
export const verifyToken = createMiddleware<AppEnv>(async (c, next) => {
	c.set(
		'subject',
		await auth.verifyRequest(c.req.raw, isMcp(c.req.path) ? apiUrl(c, MCP_PATH) : undefined),
	);
	await next();
});

/** Attaches the domain context and resolves the caller (if any) once per request. */
export const attachContext = createMiddleware<AppEnv>(async (c, next) => {
	c.set('ctx', ctx);
	c.set('principal', null);
	c.set('accountDeleted', false);
	const subject = c.get('subject');
	if (subject) {
		const caller = await resolveCaller(ctx, subject);
		if (caller.deleted) c.set('accountDeleted', true);
		else c.set('principal', { userId: caller.userId, role: caller.role });
	}
	await next();
});
