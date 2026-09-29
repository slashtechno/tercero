import { api, unwrap } from '$lib/api/client.ts';
import type { Notification } from '$lib/api/types.ts';

/**
 * Unread count for the nav badge + the inbox list. Refreshed on sign-in and when the app regains focus;
 * no polling or push (see docs/decisions.md 0011).
 */
class Inbox {
	unread = $state(0);
	items = $state<Notification[] | null>(null);

	async refreshCount() {
		this.unread = (await unwrap(api.me.notifications.unread.$get())).unread;
	}
	async load() {
		const data = await unwrap(api.me.notifications.$get());
		this.items = data.items;
		this.unread = data.unread;
	}
	async markAllRead() {
		await unwrap(api.me.notifications.read.$post({ json: {} }));
		this.unread = 0;
		this.items =
			this.items?.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })) ?? null;
	}
	reset() {
		this.unread = 0;
		this.items = null;
	}
}

export const inbox = new Inbox();
