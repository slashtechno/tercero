<script lang="ts">
import type { HTMLInputAttributes } from 'svelte/elements';

let { checked = $bindable(false), ...rest }: HTMLInputAttributes = $props();
</script>

<input type="checkbox" class="size-5 shrink-0 accent-brand" bind:checked {...rest} />
