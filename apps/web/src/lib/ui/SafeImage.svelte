<script lang="ts">
// An <img> that tells its parent when the file cannot load (storage down), so the parent can show a fallback instead of a broken-image icon.
import type { HTMLImgAttributes } from 'svelte/elements';

let { onfail, ...rest }: HTMLImgAttributes & { alt: string; onfail: () => void } = $props();
let el = $state<HTMLImageElement>();
// The server-rendered image can fail before the page is interactive, when `onerror` is not attached yet. Look again once it is.
$effect(() => {
	if (el?.complete && el.naturalWidth === 0) onfail();
});
</script>

<img bind:this={el} {...rest} onerror={onfail} />
