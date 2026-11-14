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

// Arrow keys move the choice, and only the selected button is a tab stop (the radio-group pattern).
function onkeydown(e: KeyboardEvent) {
	const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
	if (!step) return;
	e.preventDefault();
	const i = options.findIndex((o) => o.value === value);
	const next = options[(i + step + options.length) % options.length];
	if (!next) return;
	onchange(next.value);
	(e.currentTarget as HTMLElement)
		.querySelector<HTMLElement>(`[data-value="${next.value}"]`)
		?.focus();
}
</script>

<div role="radiogroup" aria-label={label} class="flex min-w-0 gap-1 rounded-xl bg-surface-muted p-1">
	{#each options as o (o.value)}
		<button
			type="button"
			role="radio"
			aria-checked={value === o.value}
			tabindex={value === o.value ? 0 : -1}
			data-value={o.value}
			{onkeydown}
			onclick={() => onchange(o.value)}
			class="min-h-9 flex-1 rounded-lg px-2 py-1 text-xs transition sm:text-sm {value !== o.value ? 'text-ink hover:bg-surface' : o.value === '' ? 'bg-surface font-medium text-ink-muted shadow-sm' : 'bg-brand font-medium text-white'}"
		>{o.label}</button>
	{/each}
</div>
