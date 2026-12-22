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
	<ScrollRow class="mb-4 border-b border-line">
	<Tabs.List class="flex gap-5">
		{#each tabs as t (t.key)}
			<Tabs.Trigger
				value={t.key}
				class="min-h-11 shrink-0 whitespace-nowrap border-b-2 border-transparent text-sm text-ink-muted transition-colors hover:text-ink data-[state=active]:border-ink data-[state=active]:font-medium data-[state=active]:text-ink pointer-fine:min-h-10"
			>
				{t.label}{#if t.count !== undefined}<span class="ml-1.5 rounded bg-surface-muted px-1.5 py-0.5 text-xs tabular-nums text-ink-muted">{t.count}</span>{/if}
			</Tabs.Trigger>
		{/each}
	</Tabs.List>
	</ScrollRow>
	{#if children}<Tabs.Content value={active}>{@render children()}</Tabs.Content>{/if}
</Tabs.Root>
