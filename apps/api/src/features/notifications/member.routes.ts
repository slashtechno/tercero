import { idSchema, paginationSchema, parseNotification, renderNotification } from '@tercero/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import type { AuthedEnv } from '../../http/context.ts';
import { validate } from '../../http/validate.ts';

/** Mounted at /me/notifications. Rows are always scoped to the caller. */
export const notificationsMember = new Hono<AuthedEnv>()
	.get('/', validate('query', paginationSchema), async (c) => {
		const { repos } = c.get('ctx');
		const userId = c.get('principal').userId;
		const [page, unread] = await Promise.all([
			repos.notifications.listForUser(userId, c.req.valid('query')),
			repos.notifications.countUnread(userId),
		]);
		const items = page.items.flatMap((r) => {
			const n = parseNotification(r);
			return n
				? [{ id: r.id, createdAt: r.createdAt, readAt: r.readAt, ...renderNotification(n) }]
				: [];
		});
		return c.json({ items, nextCursor: page.nextCursor, unread });
	})
	.get('/unread', async (c) =>
		c.json({
			unread: await c.get('ctx').repos.notifications.countUnread(c.get('principal').userId),
		}),
	)
	/** Omit `ids` to mark everything read. */
	.post(
		'/read',
		validate('json', z.object({ ids: z.array(idSchema).max(100).optional() })),
		async (c) => {
			await c
				.get('ctx')
				.repos.notifications.markRead(c.get('principal').userId, c.req.valid('json').ids);
			return c.json({ ok: true });
		},
	);
