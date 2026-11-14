import { errorMessage } from '$lib/api/client.ts';

type Toast = { id: number; kind: 'info' | 'success' | 'error'; text: string };

/** Info/success toasts fade after 4s; errors stay until tapped. Identical visible messages are not repeated. */
class Toasts {
	items = $state<Toast[]>([]);
	push(kind: Toast['kind'], text: string) {
		if (this.items.some((t) => t.text === text)) return;
		const id = Date.now() + Math.random();
		this.items.push({ id, kind, text });
		if (kind !== 'error') setTimeout(() => this.dismiss(id), 4000);
	}
	/** An error toast from a caught value: its message when it has one, else `fallback`. */
	fail(err: unknown, fallback: string) {
		this.push('error', errorMessage(err, fallback));
	}
	dismiss(id: number) {
		this.items = this.items.filter((t) => t.id !== id);
	}
}

export const toasts = new Toasts();
