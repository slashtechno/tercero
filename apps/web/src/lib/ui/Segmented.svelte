<script lang="ts">
// A few choices side by side; exactly one is selected. An option with value '' is the "Unknown" choice and looks neutral.
// Used for amenity fields, where Unknown is the honest default.
type Option = { value: string; label: string };
let {
	value,
	options,
	label,
	onchange,
}: {
	value: string;
	options: readonly Option[];
	label: string;
	onchange: (v: string) => void;
} = $props();
</script>

<div role="radiogroup" aria-label={label} class="flex min-w-0 gap-1 rounded-xl bg-surface-muted p-1">
	{#each options as o (o.value)}
		<button
			type="button"
			role="radio"
			aria-checked={value === o.value}
			onclick={() => onchange(o.value)}
			class="min-h-9 flex-1 rounded-lg px-2 py-1 text-xs transition sm:text-sm {value !== o.value ? 'text-ink hover:bg-surface' : o.value === '' ? 'bg-surface font-medium text-ink-muted shadow-sm' : 'bg-brand font-medium text-white'}"
		>{o.label}</button>
	{/each}
</div>
