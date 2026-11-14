<script lang="ts">
// A few choices side by side. Nothing is selected until the person picks one; tapping the chosen one again clears it.
// Used for "unknown unless answered" fields such as amenities.
type Option = { value: string; label: string };
let {
	value,
	options,
	label,
	onchange,
}: {
	value: string | undefined;
	options: readonly Option[];
	label: string;
	onchange: (v: string | undefined) => void;
} = $props();
</script>

<div role="radiogroup" aria-label={label} class="flex min-w-0 gap-1 rounded-xl bg-surface-muted p-1">
	{#each options as o (o.value)}
		<button
			type="button"
			role="radio"
			aria-checked={value === o.value}
			onclick={() => onchange(value === o.value ? undefined : o.value)}
			class="min-h-9 flex-1 rounded-lg px-3 py-1 text-sm transition {value === o.value ? 'bg-brand font-medium text-white' : 'text-ink hover:bg-surface'}"
		>{o.label}</button>
	{/each}
</div>
