type Toast = { id: number; kind: 'info' | 'success' | 'error'; text: string };

class Toasts {
	items = $state<Toast[]>([]);
	push(kind: Toast['kind'], text: string) {
		const id = Date.now() + Math.random();
		this.items.push({ id, kind, text });
		setTimeout(() => this.dismiss(id), 4000);
	}
	dismiss(id: number) {
		this.items = this.items.filter((t) => t.id !== id);
	}
}

export const toasts = new Toasts();
