<script lang="ts">
// One statement that is true, false or unknown. Each tap moves on: unknown → yes → no → unknown.
import Icon from './Icon.svelte';

let {
	label,
	value,
	onchange,
}: { label: string; value: boolean | undefined; onchange: (v: boolean | undefined) => void } =
	$props();

const next = { unknown: true, yes: false, no: undefined } as const;
const state = $derived(value === undefined ? 'unknown' : value ? 'yes' : 'no');
const look = {
	unknown: 'border-line bg-surface text-ink hover:bg-surface-muted',
	yes: 'border-brand bg-brand text-white',
	no: 'border-line bg-surface-muted text-ink-muted line-through',
};
</script>

<button type="button" aria-label="{label}: {state}" class="inline-flex min-h-11 items-center gap-1.5 rounded-control border px-3 text-sm transition-colors pointer-fine:min-h-8 {look[state]}" onclick={() => onchange(next[state])}>
	{#if state !== 'unknown'}<Icon name={state === 'yes' ? 'check' : 'x'} class="size-4 shrink-0" />{/if}{label}
</button>
