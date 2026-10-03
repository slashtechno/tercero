import { createCtx, resolveCaller } from '@tercero/core';
import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../http/context.ts';

const ctx = createCtx();
export const auth = ctx.auth;

/** Attaches the domain context and resolves the caller (if any) once per request. */
export const attachContext = createMiddleware<AppEnv>(async (c, next) => {
	c.set('ctx', ctx);
	c.set('principal', null);
	c.set('accountDeleted', false);
	const subject = await auth.verifyRequest(c.req.raw);
	if (subject) {
		const caller = await resolveCaller(ctx, subject);
		if (caller.deleted) c.set('accountDeleted', true);
		else c.set('principal', { userId: caller.userId, role: caller.role });
	}
	await next();
});
