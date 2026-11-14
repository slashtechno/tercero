<script lang="ts">
import Icon from './Icon.svelte';
import { toasts } from './toast.svelte.ts';

const tones = {
	info: 'bg-ink text-canvas',
	success: 'bg-brand text-white',
	error: 'bg-danger text-white',
};
</script>

<div class="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4" role="status" aria-live="polite">
	{#each toasts.items as t (t.id)}
		<button type="button" onclick={() => toasts.dismiss(t.id)} class="pointer-events-auto flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-left text-sm shadow-lg {tones[t.kind]}">
			{t.text}{#if t.kind === 'error'}<Icon name="x" /><span class="sr-only">Dismiss</span>{/if}
		</button>
	{/each}
</div>
