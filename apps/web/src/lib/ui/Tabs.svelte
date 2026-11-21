<script lang="ts">
// A tab bar with its panel. The panel is the children: it is linked to the active tab for screen readers, and the
// library handles arrow keys, Home and End. Put the content of the active tab inside, so each tab has one panel.
import { Tabs } from 'bits-ui';
import type { Snippet } from 'svelte';
import ScrollRow from './ScrollRow.svelte';

type Tab = { key: string; label: string; count?: number };
let {
	tabs,
	active = $bindable(),
	children,
}: { tabs: Tab[]; active: string; children?: Snippet } = $props();
</script>

<Tabs.Root bind:value={active}>
	<ScrollRow fade="from-surface-muted" class="mb-4 overflow-hidden rounded-full bg-surface-muted">
	<Tabs.List class="flex gap-1 p-1">
		{#each tabs as t (t.key)}
			<Tabs.Trigger
				value={t.key}
				class="min-h-11 flex-1 shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-ink-muted transition data-[state=active]:bg-surface data-[state=active]:font-medium data-[state=active]:text-ink data-[state=active]:shadow-sm"
			>
				{t.label}{#if t.count !== undefined}<span class="ml-1 text-xs text-ink-muted">{t.count}</span>{/if}
			</Tabs.Trigger>
		{/each}
	</Tabs.List>
	</ScrollRow>
	{#if children}<Tabs.Content value={active}>{@render children()}</Tabs.Content>{/if}
</Tabs.Root>
