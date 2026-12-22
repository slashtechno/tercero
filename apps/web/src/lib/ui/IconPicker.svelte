<script lang="ts">
// Grid of the pictograms in the shared registry; used for category icons.
import { type IconName, pictogramNames } from '@tercero/shared';
import { RadioGroup } from 'bits-ui';
import Icon from './Icon.svelte';

let { value = $bindable<IconName>('pin') }: { value?: IconName } = $props();
</script>

<RadioGroup.Root bind:value aria-label="Icon" orientation="horizontal" class="grid max-h-48 grid-cols-6 gap-1 overflow-y-auto rounded-control border border-line bg-surface p-2 sm:grid-cols-8">
	{#each pictogramNames as name (name)}
		<RadioGroup.Item value={name} title={name} class="flex aspect-square items-center justify-center rounded-control {value === name ? 'bg-brand text-white' : 'text-ink-muted hover:bg-surface-muted'}">
			<Icon {name} class="size-5" />
		</RadioGroup.Item>
	{/each}
</RadioGroup.Root>
