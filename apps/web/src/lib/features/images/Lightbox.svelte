<script lang="ts">
// Full-screen photo viewer: arrows/swipe to move, Esc or tap outside to close. Uses <dialog> for focus trapping.
import { Icon } from '$ui';

type Img = { id: string; url: string; alt: string; width: number; height: number };
let { images, index = $bindable<number | null>(null) }: { images: Img[]; index?: number | null } =
	$props();
let dialog = $state<HTMLDialogElement>();
let touchX = 0;

$effect(() => {
	if (index === null) dialog?.close();
	else if (!dialog?.open) dialog?.showModal();
});
const step = (d: number) => {
	if (index !== null) index = (index + d + images.length) % images.length;
};
function onkeydown(e: KeyboardEvent) {
	if (e.key === 'ArrowRight') step(1);
	if (e.key === 'ArrowLeft') step(-1);
}
const current = $derived(index === null ? null : images[index]);
</script>

<dialog
	bind:this={dialog}
	class="m-0 h-dvh max-h-none w-screen max-w-none bg-black/95 p-0 text-white backdrop:bg-black/80"
	onclose={() => (index = null)}
	{onkeydown}
	ontouchstart={(e) => (touchX = e.touches[0]?.clientX ?? 0)}
	ontouchend={(e) => {
		const dx = (e.changedTouches[0]?.clientX ?? 0) - touchX;
		if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
	}}
>
	{#if current}
		<button type="button" class="absolute inset-0 flex items-center justify-center" aria-label="Close" onclick={() => (index = null)}>
			<img src={current.url} alt={current.alt} class="max-h-[90dvh] max-w-full object-contain" />
		</button>
		<button type="button" class="absolute right-3 top-[calc(env(safe-area-inset-top)+0.75rem)] flex size-11 items-center justify-center rounded-full bg-white/10" aria-label="Close" onclick={() => (index = null)}><Icon name="x" class="size-5" /></button>
		{#if images.length > 1}
			<button type="button" class="absolute left-2 top-1/2 flex size-11 items-center justify-center rounded-full bg-white/10" aria-label="Previous photo" onclick={() => step(-1)}><Icon name="chevron-left" class="size-6" /></button>
			<button type="button" class="absolute right-2 top-1/2 flex size-11 items-center justify-center rounded-full bg-white/10" aria-label="Next photo" onclick={() => step(1)}><Icon name="chevron-right" class="size-6" /></button>
			<p class="absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+1rem)] text-center text-sm">{(index ?? 0) + 1} / {images.length}{#if current.alt} · {current.alt}{/if}</p>
		{/if}
	{/if}
</dialog>
