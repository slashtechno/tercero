import { canRemovePending, hasRole } from '@tercero/authz';
import { DomainError } from '@tercero/core';
import type { Role } from '@tercero/shared';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import type { AppEnv, AuthedEnv } from '../http/context.ts';

/** Tier gate: the request must carry a valid identity. */
export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
	if (c.get('accountDeleted')) throw new DomainError('ACCOUNT_DELETED', 'This account was deleted');
	if (!c.get('principal')) throw new HTTPException(401, { message: 'Sign in required' });
	await next();
});

/** Tier gate: /staff uses MODERATOR, /admin uses ADMIN. Not for use on individual routes. */
export function requireRole(role: Role) {
	return createMiddleware<AuthedEnv>(async (c, next) => {
		if (!hasRole(c.get('principal'), role))
			throw new HTTPException(403, { message: 'Not allowed' });
		await next();
	});
}

/** Inline ownership check in /me handlers (delete a pending photo). */
export function assertCanRemovePending(...args: Parameters<typeof canRemovePending>) {
	if (!canRemovePending(...args)) throw new HTTPException(403, { message: 'Not allowed' });
}
