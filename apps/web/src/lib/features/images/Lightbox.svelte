<script lang="ts">
// Full-screen photo viewer: arrows or swipe to move, Esc or the close button to close. The dialog library traps focus,
// locks page scroll and restores focus on close.
import { Dialog } from 'bits-ui';
import { Icon } from '$ui';

type Img = { id: string; url: string; alt: string; width: number; height: number };
let { images, openId = $bindable<string | null>(null) }: { images: Img[]; openId?: string | null } =
	$props();
let touchX = 0;

const index = $derived(openId === null ? -1 : images.findIndex((i) => i.id === openId));
const current = $derived(images[index]);
const step = (d: number) => {
	if (index >= 0) openId = images[(index + d + images.length) % images.length]?.id ?? null;
};
// The open photo is gone (it failed to load): close instead of leaving an empty overlay.
$effect(() => {
	if (openId !== null && index < 0) openId = null;
});
function onkeydown(e: KeyboardEvent) {
	if (e.key === 'ArrowRight') step(1);
	if (e.key === 'ArrowLeft') step(-1);
}
const button = 'absolute flex size-11 items-center justify-center rounded-full bg-white/10';
</script>

<Dialog.Root open={openId !== null} onOpenChange={(open) => { if (!open) openId = null; }}>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-50 bg-black/95" />
		<Dialog.Content
			class="fixed inset-0 z-50 text-white outline-none"
			{onkeydown}
			ontouchstart={(e) => (touchX = e.touches[0]?.clientX ?? 0)}
			ontouchend={(e) => {
				const dx = (e.changedTouches[0]?.clientX ?? 0) - touchX;
				if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
			}}
		>
			<Dialog.Title class="sr-only">Photo viewer</Dialog.Title>
			<Dialog.Description class="sr-only">{current?.alt || 'Photo'}</Dialog.Description>
			{#if current}
				<Dialog.Close class="absolute inset-0 flex items-center justify-center" aria-label="Close">
					<img src={current.url} alt={current.alt} class="max-h-[90dvh] max-w-full object-contain" />
				</Dialog.Close>
				<Dialog.Close class="{button} right-3 top-[calc(env(safe-area-inset-top)+0.75rem)]" aria-label="Close"><Icon name="x" class="size-5" /></Dialog.Close>
				{#if images.length > 1}
					<button type="button" class="{button} left-2 top-1/2" aria-label="Previous photo" onclick={() => step(-1)}><Icon name="chevron-left" class="size-6" /></button>
					<button type="button" class="{button} right-2 top-1/2" aria-label="Next photo" onclick={() => step(1)}><Icon name="chevron-right" class="size-6" /></button>
					<p class="absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+1rem)] text-center text-sm">{index + 1} / {images.length}{current.alt ? ` · ${current.alt}` : ''}</p>
				{/if}
			{/if}
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
