import { createAuthProvider } from '@tercero/auth';
import { createCtx } from '@tercero/core';
import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../http/context.ts';

const ctx = createCtx();
export const auth = createAuthProvider();

/** Attaches the domain context and resolves the caller (if any) once per request. */
export const attachContext = createMiddleware<AppEnv>(async (c, next) => {
	c.set('ctx', ctx);
	const subject = await auth.verifyRequest(c.req.raw);
	if (!subject) {
		c.set('principal', null);
		return next();
	}
	const user = await ctx.repos.users.findOrCreateByIdentity(subject, () =>
		auth.fetchIdentity(subject.subject),
	);
	c.set(
		'principal',
		user.deletedAt
			? null
			: { userId: user.id, globalRole: user.globalRole, memberships: user.memberships },
	);
	await next();
});
