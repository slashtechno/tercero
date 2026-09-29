<script lang="ts">
type Tab = { key: string; label: string; count?: number };
let { tabs, active = $bindable() }: { tabs: Tab[]; active: string } = $props();
</script>

<div class="mb-4 flex gap-1 rounded-full bg-surface-muted p-1" role="tablist">
	{#each tabs as t (t.key)}
		<button
			type="button"
			role="tab"
			aria-selected={active === t.key}
			onclick={() => (active = t.key)}
			class="flex-1 rounded-full px-3 py-1.5 text-sm transition {active === t.key ? 'bg-surface font-medium shadow-sm' : 'text-ink-muted'}"
		>
			{t.label}{#if t.count !== undefined}<span class="ml-1 text-xs text-ink-muted">{t.count}</span>{/if}
		</button>
	{/each}
</div>
