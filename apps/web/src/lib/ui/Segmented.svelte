<script lang="ts">
// A few choices side by side; exactly one is selected (a radio group: the library handles arrow keys and focus).
// An option with value '' is the "Unknown" choice and looks neutral.
// `fill` (default) is a full-width bar, as in amenity fields where Unknown is the honest default. `pill` is a compact
// toggle (list/map). `underline` is a scrolling row of tabs (categories).
import { RadioGroup } from 'bits-ui';
import Icon from './Icon.svelte';

type Option = { value: string; label: string; icon?: string };
type Variant = 'fill' | 'pill' | 'underline';
let {
	value,
	options,
	label,
	onchange,
	variant = 'fill',
}: {
	value: string;
	options: readonly Option[];
	label: string;
	onchange: (v: string) => void;
	variant?: Variant;
} = $props();

const shapes: Record<
	Variant,
	{ box: string; button: string; on: string; off: string; unknown: string }
> = {
	fill: {
		box: 'flex min-w-0 gap-1 rounded-xl bg-surface-muted p-1',
		button: 'min-h-9 flex-1 rounded-lg px-2 py-1 text-xs transition sm:text-sm',
		on: 'bg-brand font-medium text-white',
		off: 'text-ink hover:bg-surface',
		unknown: 'bg-surface font-medium text-ink-muted shadow-sm',
	},
	pill: {
		box: 'inline-flex rounded-lg border border-line bg-surface p-0.5',
		button: 'inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-sm',
		on: 'bg-ink text-white',
		off: 'text-ink-muted',
		unknown: 'bg-ink text-white',
	},
	underline: {
		box: 'no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4',
		button: 'min-h-11 shrink-0 border-b-2 px-3 text-sm',
		on: 'border-brand font-semibold text-ink',
		off: 'border-transparent text-ink-muted',
		unknown: 'border-brand font-semibold text-ink',
	},
};
const shape = $derived(shapes[variant]);

// The library does not take an empty string as an item value, so '' travels as a placeholder.
const NONE = '__none__';
const toItem = (v: string) => (v === '' ? NONE : v);
const fromItem = (v: string) => (v === NONE ? '' : v);
</script>

<RadioGroup.Root value={toItem(value)} onValueChange={(v) => onchange(fromItem(v))} aria-label={label} orientation="horizontal" class={shape.box}>
	{#each options as o (o.value)}
		<RadioGroup.Item
			value={toItem(o.value)}
			class="{shape.button} {value === o.value ? (o.value === '' ? shape.unknown : shape.on) : shape.off}"
		>{#if o.icon}<Icon name={o.icon} class="size-4" />{/if}{o.label}</RadioGroup.Item>
	{/each}
</RadioGroup.Root>
