import { accountDeletedAtProvider, DomainError } from '@tercero/core';
import { Hono } from 'hono';
import type { AppEnv } from '../../http/context.ts';

/**
 * Mounted at /public/account-notices. The sign-in provider calls it, not a person: the signature on the message is the
 * check. An answer other than 2xx makes the provider send the message again later.
 */
export const accountNotices = new Hono<AppEnv>().post('/', async (c) => {
	const ctx = c.get('ctx');
	const notice = await ctx.auth.readNotice(c.req.raw);
	if (!notice) throw new DomainError('INVALID', 'Not signed by the sign-in provider');
	if (notice.deleted) await accountDeletedAtProvider(ctx, notice.deleted);
	return c.body(null, 204);
});
