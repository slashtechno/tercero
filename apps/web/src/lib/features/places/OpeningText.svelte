<script lang="ts">
// "Open until 9 PM", "Closed, opens 8 AM tomorrow".
import type { OpenStatus } from '@tercero/shared';

let { opening }: { opening: OpenStatus } = $props();
</script>

{#if opening.open}<span class="font-medium text-open">Open</span>{#if opening.next}{' '}{opening.next}{/if}{:else}Closed{#if opening.next}, {opening.next}{/if}{/if}
