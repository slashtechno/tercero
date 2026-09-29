import { type Action, can } from '@tercero/authz';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import type { AppEnv, AuthedEnv } from '../http/context.ts';

/** Tier gate: the request must carry a valid identity. */
export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
	if (!c.get('principal')) throw new HTTPException(401, { message: 'Sign in required' });
	await next();
});

/** Tier gate: global admin only. */
export const requireGlobalAdmin = createMiddleware<AuthedEnv>(async (c, next) => {
	if (c.get('principal').globalRole !== 'ADMIN')
		throw new HTTPException(403, { message: 'Admin only' });
	await next();
});

/**
 * Route gate for community-scoped staff actions. Reads `:communityId` from the path, so every
 * staff route must be mounted under `/communities/:communityId/...`.
 */
export function requireCan(action: Action) {
	return createMiddleware<AuthedEnv>(async (c, next) => {
		const communityId = c.req.param('communityId');
		if (!communityId) throw new Error(`requireCan(${action}) used on a route without :communityId`);
		if (!can(c.get('principal'), action, { communityId }))
			throw new HTTPException(403, { message: 'Not allowed' });
		await next();
	});
}

/** Inline check for ownership-style rules inside member handlers. */
export function assertCan(...args: Parameters<typeof can>) {
	if (!can(...args)) throw new HTTPException(403, { message: 'Not allowed' });
}
