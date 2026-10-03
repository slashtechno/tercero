<script lang="ts">
// Grid of every icon in the shared icon registry; used for category icons.
import { iconNames } from '@tercero/shared';
import Icon from './Icon.svelte';

let { value = $bindable('pin') }: { value?: string } = $props();
</script>

<div class="grid max-h-48 grid-cols-6 gap-1 sm:grid-cols-8 overflow-y-auto rounded-xl border border-line bg-surface p-2" role="radiogroup" aria-label="Icon">
	{#each iconNames as name (name)}
		<button type="button" role="radio" aria-checked={value === name} title={name} onclick={() => (value = name)}
			class="flex aspect-square items-center justify-center rounded-lg {value === name ? 'bg-brand text-white' : 'text-ink-muted hover:bg-surface-muted'}">
			<Icon {name} class="size-5" />
		</button>
	{/each}
</div>
