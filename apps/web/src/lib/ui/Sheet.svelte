<script lang="ts">
// A panel over the page: from the bottom on a phone, a centred box from `md` up. For a short choice (filters, cities).
// Escape, the close button and a tap outside close it.
import { Dialog } from 'bits-ui';
import type { Snippet } from 'svelte';
import Icon from './Icon.svelte';

let {
	open = $bindable(false),
	title,
	children,
	footer,
	focusField = false,
}: {
	open?: boolean;
	title: string;
	children: Snippet;
	footer?: Snippet;
	/** Put the cursor in the first text field, when typing is what the sheet is for. */
	focusField?: boolean;
} = $props();
let body = $state<HTMLElement>();
function onOpenAutoFocus(e: Event) {
	const field = focusField && body?.querySelector<HTMLElement>('input, textarea');
	if (!field) return;
	e.preventDefault();
	field.focus();
}
</script>

<Dialog.Root bind:open>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-50 bg-black/40" />
		<Dialog.Content {onOpenAutoFocus} class="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[85dvh] w-full max-w-md flex-col rounded-t-card border border-line bg-surface shadow-xl outline-none md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:rounded-card">
			<div class="flex items-center justify-between border-b border-line py-1 pl-4 pr-1">
				<Dialog.Title class="font-semibold">{title}</Dialog.Title>
				<Dialog.Close aria-label="Close" class="grid size-11 place-items-center rounded-control text-ink-muted hover:text-ink"><Icon name="x" class="size-5" /></Dialog.Close>
			</div>
			<div bind:this={body} class="min-h-0 flex-1 overflow-y-auto p-4">{@render children()}</div>
			{#if footer}<div class="safe-bottom flex gap-2 border-t border-line px-4 pt-3 md:pb-3">{@render footer()}</div>{:else}<div class="safe-bottom"></div>{/if}
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
