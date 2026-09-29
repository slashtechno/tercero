<script lang="ts">
import { PUBLIC_API_BASE_URL } from '$env/static/public';
import { authHeaders } from '$lib/auth/session.svelte.ts';
import { Button, Icon, toasts } from '$ui';
import { prepareImage } from './resize.ts';

let { placeId, onuploaded }: { placeId: string; onuploaded?: () => void } = $props();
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
		const res = await fetch(`${PUBLIC_API_BASE_URL}/me/images/places/${placeId}`, {
			method: 'POST',
			body: form,
			headers: await authHeaders(),
		});
		if (!res.ok) throw new Error((await res.json()).error?.message ?? 'Upload failed');
		toasts.push('success', 'Photo submitted for review');
		onuploaded?.();
	} catch (e) {
		toasts.push('error', e instanceof Error ? e.message : 'Upload failed');
	} finally {
		busy = false;
		input.value = '';
	}
}
</script>

<input bind:this={input} type="file" accept="image/*" capture="environment" class="hidden" onchange={(e) => { const f = e.currentTarget.files?.[0]; if (f) upload(f); }} />
<Button variant="secondary" size="sm" loading={busy} onclick={() => input.click()}><Icon name="camera" />Add photo</Button>
