<script lang="ts">
// One statement about a place. Each tap moves on: unknown → yes → no → unknown. Without `no` (how a no reads), it is
// only on or off.
import Icon from './Icon.svelte';

let {
	label,
	no,
	value,
	onchange,
}: {
	label: string;
	no?: string;
	value: boolean | undefined;
	onchange: (v: boolean | undefined) => void;
} = $props();

const next = $derived({ unknown: true, yes: no ? false : undefined, no: undefined });
const state = $derived(value === undefined ? 'unknown' : value ? 'yes' : 'no');
const look = {
	unknown: 'border-line bg-surface text-ink hover:bg-surface-muted',
	yes: 'border-brand bg-brand text-white',
	no: 'border-line bg-surface-muted text-ink-muted',
};
</script>

<button type="button" aria-label="{label}: {state}" class="inline-flex min-h-11 items-center gap-1.5 rounded-control border px-3 text-sm transition-colors pointer-fine:min-h-8 {look[state]}" onclick={() => onchange(next[state])}>
	{#if state !== 'unknown'}<Icon name={state === 'yes' ? 'check' : 'x'} class="size-4 shrink-0" />{/if}{state === 'no' ? no : label}
</button>
