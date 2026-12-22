<script lang="ts">
// When something happened: "2 weeks ago". Hover shows the exact time, and a tap switches to it. Every moment on
// screen goes through here, so wording and time zone change in one place.
import { exactTime, timeAgo } from '$lib/format/time.ts';

let {
	at,
	inLink = false,
}: {
	at: string | Date;
	/** Inside a link or button a tap already does something, so only hover shows the exact time. */
	inLink?: boolean;
} = $props();
let showExact = $state(false);
const iso = $derived(new Date(at).toISOString());
</script>

{#snippet time()}<time datetime={iso} title={exactTime(at)}>{showExact ? exactTime(at) : timeAgo(at)}</time>{/snippet}

{#if inLink}{@render time()}{:else}<button type="button" class="cursor-pointer text-left decoration-dotted underline-offset-2 hover:underline" onclick={() => (showExact = !showExact)}>{@render time()}</button>{/if}
