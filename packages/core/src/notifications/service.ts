import { readVar } from '@tercero/config';
import { type NotificationInput, renderNotification } from '@tercero/shared';
import type { Ctx } from '../context.ts';

/**
 * Tells a user something happened: always writes the in-app row, then emails if they opted in and have an
 * address. Delivery failures are logged, never thrown — a review must not fail because email is down.
 */
export async function notify(ctx: Ctx, userId: string, n: NotificationInput) {
	await ctx.repos.notifications.create(userId, n.kind, n.payload);
	const user = await ctx.repos.users.findById(userId);
	if (!user?.email || user.deletedAt || !user.emailNotifications) return;
	const { title, body, path } = renderNotification(n);
	const origin = readVar('PUBLIC_WEB_ORIGIN');
	try {
		await ctx.email.send({
			to: user.email,
			subject: title,
			text: `${body}\n\n${origin}${path}\n\nTurn these emails off under You → Settings: ${origin}/me?tab=settings`,
		});
	} catch (err) {
		console.error('[notify] email failed', err);
	}
}
