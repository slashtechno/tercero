<script lang="ts">
import { PUBLIC_API_BASE_URL } from '$env/static/public';
import { authHeaders } from '$lib/auth/session.svelte.ts';
import { Button, Icon, toasts } from '$ui';
import { prepareImage } from './resize.ts';

type Props = {
	placeId: string;
	/** Stored as the photo's alt text; pass the place name. */
	alt?: string;
	onuploaded?: () => void;
};
let { placeId, alt = '', onuploaded }: Props = $props();
let input: HTMLInputElement;
let busy = $state(false);

// Multipart upload uses plain fetch: Hono RPC's typed client does not model FormData bodies.
async function upload(file: File) {
	busy = true;
	try {
		const { blob, width, height } = await prepareImage(file);
		const form = new FormData();
		form.set('file', blob, 'photo.webp');
		form.set('width', String(width));
		form.set('height', String(height));
		form.set('alt', alt);
		const res = await fetch(`${PUBLIC_API_BASE_URL}/me/images/places/${placeId}`, {
			method: 'POST',
			body: form,
			headers: await authHeaders(),
		});
		if (!res.ok) {
			const body = await res.json().catch(() => null); // proxies can answer with HTML (e.g. 413)
			throw new Error(body?.error?.message ?? `Upload failed (${res.status})`);
		}
		toasts.push('success', 'Photo submitted for review');
		onuploaded?.();
	} finally {
		busy = false;
		input.value = '';
	}
}
</script>

<input bind:this={input} type="file" accept="image/*" class="hidden" onchange={(e) => { const f = e.currentTarget.files?.[0]; if (f) upload(f); }} />
<Button variant="secondary" size="sm" loading={busy} onclick={() => input.click()}><Icon name="camera" />Add photo</Button>
