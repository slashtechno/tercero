<script lang="ts">
// Actions that are rare or hard to take back, behind a "More" button, so they do not compete with the main one.
import { DropdownMenu } from 'bits-ui';
import Icon from './Icon.svelte';

type Item = { label: string; onselect: () => void; tone?: 'danger' };
let {
	items,
	label = 'More',
	disabled = false,
}: { items: Item[]; label?: string; disabled?: boolean } = $props();
</script>

{#if items.length}
	<DropdownMenu.Root>
		<DropdownMenu.Trigger {disabled} class="inline-flex min-h-11 items-center gap-1 rounded-control border border-line bg-surface px-3 text-sm font-medium hover:bg-surface-muted disabled:opacity-60 pointer-fine:min-h-8 pointer-fine:px-2.5">
			{label}<Icon name="chevron-down" class="size-4 text-ink-muted" />
		</DropdownMenu.Trigger>
		<DropdownMenu.Portal>
			<DropdownMenu.Content align="end" sideOffset={4} class="z-50 min-w-44 rounded-card border border-line bg-surface p-1 text-sm shadow-lg outline-none">
				{#each items as item (item.label)}
					<DropdownMenu.Item onSelect={item.onselect} class="flex min-h-11 cursor-pointer items-center rounded-control px-2.5 outline-none data-highlighted:bg-surface-muted pointer-fine:min-h-8 {item.tone === 'danger' ? 'text-danger-ink' : ''}">{item.label}</DropdownMenu.Item>
				{/each}
			</DropdownMenu.Content>
		</DropdownMenu.Portal>
	</DropdownMenu.Root>
{/if}
