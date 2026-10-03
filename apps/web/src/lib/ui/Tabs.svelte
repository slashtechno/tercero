<script lang="ts">
type Tab = { key: string; label: string; count?: number };
let { tabs, active = $bindable() }: { tabs: Tab[]; active: string } = $props();

let list: HTMLDivElement | undefined;

// Arrow keys, Home and End move between tabs, as screen-reader and keyboard users expect of a tablist.
function onkeydown(e: KeyboardEvent) {
	const i = tabs.findIndex((t) => t.key === active);
	const next =
		e.key === 'ArrowRight'
			? (i + 1) % tabs.length
			: e.key === 'ArrowLeft'
				? (i - 1 + tabs.length) % tabs.length
				: e.key === 'Home'
					? 0
					: e.key === 'End'
						? tabs.length - 1
						: -1;
	const tab = tabs[next];
	if (!tab) return;
	e.preventDefault();
	active = tab.key;
	list?.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus();
}
</script>

<div bind:this={list} class="mb-4 flex gap-1 overflow-x-auto rounded-full bg-surface-muted p-1" role="tablist" tabindex="-1" {onkeydown}>
	{#each tabs as t (t.key)}
		<button
			type="button"
			role="tab"
			aria-selected={active === t.key}
			tabindex={active === t.key ? 0 : -1}
			onclick={() => (active = t.key)}
			class="min-h-11 flex-1 shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition {active === t.key ? 'bg-surface font-medium shadow-sm' : 'text-ink-muted'}"
		>
			{t.label}{#if t.count !== undefined}<span class="ml-1 text-xs text-ink-muted">{t.count}</span>{/if}
		</button>
	{/each}
</div>
