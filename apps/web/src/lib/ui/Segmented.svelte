<script lang="ts">
// A few choices side by side; exactly one is selected (a radio group: the library handles arrow keys and focus).
import { RadioGroup } from 'bits-ui';

let {
	value,
	options,
	label,
	onchange,
}: {
	value: string;
	options: readonly { value: string; label: string }[];
	label: string;
	onchange: (v: string) => void;
} = $props();

// The library does not take an empty string as an item value, so '' travels as a placeholder.
const NONE = '__none__';
const toItem = (v: string) => (v === '' ? NONE : v);
const fromItem = (v: string) => (v === NONE ? '' : v);
</script>

<RadioGroup.Root value={toItem(value)} onValueChange={(v) => onchange(fromItem(v))} aria-label={label} orientation="horizontal" class="flex min-w-0 gap-1 rounded-control bg-surface-muted p-1">
	{#each options as o (o.value)}
		<RadioGroup.Item
			value={toItem(o.value)}
			class="min-h-9 flex-1 rounded px-2 py-1 text-xs transition sm:text-sm pointer-fine:min-h-7 {value === o.value ? 'bg-surface font-medium text-ink shadow-sm' : 'text-ink-muted hover:text-ink'}"
		>{o.label}</RadioGroup.Item>
	{/each}
</RadioGroup.Root>
