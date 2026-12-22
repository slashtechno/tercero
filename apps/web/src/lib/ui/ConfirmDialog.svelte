<script lang="ts">
// The dialog behind `confirmAction` (confirm.svelte.ts). Focus starts on Cancel, so Enter never deletes by accident.
import { AlertDialog } from 'bits-ui';
import Button from './Button.svelte';
import { confirmation, type Question } from './confirm.svelte.ts';

// The last question stays while the dialog closes, so the text does not vanish first.
let shown = $state<Question | null>(null);
$effect.pre(() => {
	if (confirmation.question) shown = confirmation.question;
});
</script>

<AlertDialog.Root bind:open={() => confirmation.question !== null, (open) => !open && confirmation.answer(false)}>
	<AlertDialog.Portal>
		<AlertDialog.Overlay class="fixed inset-0 z-[60] bg-black/40" />
		<AlertDialog.Content class="fixed left-1/2 top-1/2 z-[60] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-card border border-line bg-surface p-5 shadow-xl outline-none">
			<AlertDialog.Title class="font-semibold">{shown?.title}</AlertDialog.Title>
			{#if shown?.body}<AlertDialog.Description class="mt-1.5 text-sm text-ink-muted">{shown.body}</AlertDialog.Description>{/if}
			<div class="mt-5 flex justify-end gap-2">
				<Button variant="secondary" autofocus onclick={() => confirmation.answer(false)}>Cancel</Button>
				<Button class={shown?.tone === 'danger' ? 'bg-danger hover:bg-danger hover:brightness-90' : ''} onclick={() => confirmation.answer(true)}>{shown?.action}</Button>
			</div>
		</AlertDialog.Content>
	</AlertDialog.Portal>
</AlertDialog.Root>
