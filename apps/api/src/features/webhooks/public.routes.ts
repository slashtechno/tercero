import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { AppEnv } from '../../http/context.ts';
import { auth } from '../../middleware/context.ts';

/** Auth-provider webhooks. Signature verification happens inside the provider. */
export const webhooksPublic = new Hono<AppEnv>().post('/auth', async (c) => {
	const event = await auth.parseWebhook(c.req.raw).catch(() => {
		throw new HTTPException(400, { message: 'Invalid webhook signature' });
	});
	const users = c.get('ctx').repos.users;
	if (event.type === 'user.deleted') await users.softDeleteByIdentity(auth.name, event.subject);
	if (event.type === 'user.updated') {
		const user = await users.findByIdentity(auth.name, event.subject);
		// Email and private names follow the vendor; the public name is the member's own choice.
		const { email, firstName, lastName } = event.identity;
		if (user) await users.updateProfile(user.id, { email, firstName, lastName });
	}
	return c.json({ ok: true });
});
