<script lang="ts">
import { toasts } from './toast.svelte.ts';

const tones = {
	info: 'bg-ink text-white',
	success: 'bg-brand text-white',
	error: 'bg-danger text-white',
};
</script>

<div class="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4">
	{#each toasts.items as t (t.id)}
		<button type="button" onclick={() => toasts.dismiss(t.id)} class="pointer-events-auto rounded-full px-4 py-2 text-sm shadow-lg {tones[t.kind]}">{t.text}</button>
	{/each}
</div>
