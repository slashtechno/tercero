import { api, unwrap } from '$lib/api/client.ts';
import { Paged } from '$lib/api/paged.svelte.ts';
import type { Notification } from '$lib/api/types.ts';

/**
 * Unread count for the nav badge + the inbox list. Refreshed on sign-in and when the app regains focus;
 * no polling or push (see docs/decisions.md 0011).
 */
class Inbox {
	unread = $state(0);
	/** The inbox list; each page also refreshes `unread`, which counts every page. */
	list = new Paged<Notification>(async (cursor) => {
		const data = await unwrap(api.me.notifications.$get({ query: { cursor } }));
		this.unread = data.unread;
		return data;
	});

	/** Best effort (runs in the background): a failure keeps the last known count. */
	async refreshCount() {
		try {
			this.unread = (await unwrap(api.me.notifications.unread.$get())).unread;
		} catch {}
	}
	/** Marks one notification read when it is opened; the list and badge update immediately. */
	async markRead(id: string) {
		const n = this.list.items.find((i) => i.id === id);
		if (!n || n.readAt) return;
		n.readAt = new Date().toISOString();
		this.unread = Math.max(0, this.unread - 1);
		try {
			await unwrap(api.me.notifications.read.$post({ json: { ids: [id] } }));
		} catch (err) {
			n.readAt = null; // the server did not record it, so show it as unread again
			this.unread += 1;
			throw err;
		}
	}
	async markAllRead() {
		await unwrap(api.me.notifications.read.$post({ json: {} }));
		this.unread = 0;
		this.list.items = this.list.items.map((n) => ({
			...n,
			readAt: n.readAt ?? new Date().toISOString(),
		}));
	}
	reset() {
		this.unread = 0;
		this.list.reset();
	}
}

export const inbox = new Inbox();
