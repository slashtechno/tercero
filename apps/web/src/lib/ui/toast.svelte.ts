import { toast } from 'svelte-sonner';
import { errorMessage } from '$lib/api/client.ts';

type Kind = 'info' | 'success' | 'error';

/**
 * Info and success toasts fade after 4 s; errors stay until tapped. The text is the id, so the same visible message is
 * never shown twice. The toasts are drawn by `<Toaster />`.
 */
export const toasts = {
	push(kind: Kind, text: string) {
		toast[kind](text, {
			id: text,
			duration: kind === 'error' ? Number.POSITIVE_INFINITY : 4000,
			dismissable: true,
		});
	},
	/** An error toast from a caught value: its message when it has one, else `fallback`. */
	fail(err: unknown, fallback: string) {
		this.push('error', errorMessage(err, fallback));
	},
};
