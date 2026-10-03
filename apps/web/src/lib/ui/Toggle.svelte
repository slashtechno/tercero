<script lang="ts">
// Tri-state: undefined (unknown) → true → false → undefined. Community data is often "unknown".
let {
	value,
	label,
	onchange,
}: { value: boolean | undefined; label: string; onchange: (v: boolean | undefined) => void } =
	$props();
const next = () => onchange(value === undefined ? true : value ? false : undefined);
const text = $derived(value === undefined ? 'Unknown' : value ? 'Yes' : 'No');
const style = $derived(
	value === undefined
		? 'bg-surface-muted text-ink-muted'
		: value
			? 'bg-brand-soft text-brand-strong'
			: 'bg-danger-soft text-danger',
);
</script>

<button type="button" onclick={next} class="flex min-h-11 w-full items-center justify-between rounded-xl border border-line bg-surface px-3 py-2.5 text-left">
	<span class="text-sm">{label}</span>
	<span class="rounded-full px-2.5 py-0.5 text-xs font-medium {style}">{text}</span>
</button>
