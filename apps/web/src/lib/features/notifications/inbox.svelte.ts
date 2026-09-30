import { api, unwrap } from '$lib/api/client.ts';
import type { Notification } from '$lib/api/types.ts';

/**
 * Unread count for the nav badge + the inbox list. Refreshed on sign-in and when the app regains focus;
 * no polling or push (see docs/decisions.md 0011).
 */
class Inbox {
	unread = $state(0);
	items = $state<Notification[] | null>(null);

	/** Best effort (runs in the background): a failure keeps the last known count. */
	async refreshCount() {
		try {
			this.unread = (await unwrap(api.me.notifications.unread.$get())).unread;
		} catch {}
	}
	async load() {
		const data = await unwrap(api.me.notifications.$get());
		this.items = data.items;
		this.unread = data.unread;
	}
	/** Marks one notification read when it is opened; the list and badge update immediately. */
	async markRead(id: string) {
		const n = this.items?.find((i) => i.id === id);
		if (!n || n.readAt) return;
		n.readAt = new Date().toISOString();
		this.unread = Math.max(0, this.unread - 1);
		await unwrap(api.me.notifications.read.$post({ json: { ids: [id] } }));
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
