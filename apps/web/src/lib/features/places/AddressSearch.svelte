<script lang="ts">
// A search box for addresses or cities, with the matches below it. Even one match waits for a tap: it may be the shop, or
// the town, with the same name somewhere else.
import type { Snippet } from 'svelte';
import { Busy } from '$lib/forms/busy.svelte.ts';
import type { GeocodeResult } from '$lib/map';
import { Button, Input, toasts } from '$ui';

let {
	label,
	placeholder,
	find,
	onchoose,
	results = $bindable([]),
	nothing,
	disabled = false,
	children,
}: {
	label: string;
	placeholder: string;
	/** The matches, or null when the text needed no search. */
	find: (text: string) => Promise<GeocodeResult[] | null>;
	onchoose: (result: GeocodeResult) => void;
	results?: GeocodeResult[];
	/** What to say when there is no match. */
	nothing: string;
	disabled?: boolean;
	/** More buttons beside *Find*. */
	children?: Snippet;
} = $props();
let query = $state('');
let noMatch = $state(false);
const busy = new Busy();

const search = () =>
	busy.run(async () => {
		const text = query.trim();
		if (!text) return;
		noMatch = false;
		try {
			const found = await find(text);
			results = found ?? [];
			noMatch = found?.length === 0;
		} catch (err) {
			toasts.fail(err, 'Search failed');
		}
	});
function choose(result: GeocodeResult) {
	results = [];
	onchoose(result);
}
</script>

<div class="flex gap-2">
	<Input
		bind:value={query}
		type="search"
		{placeholder}
		aria-label={label}
		onkeydown={(e: KeyboardEvent) => {
			if (e.key === 'Enter') {
				e.preventDefault();
				if (!busy.now && !disabled) search();
			}
		}}
	/>
	<Button variant="secondary" loading={busy.now} disabled={busy.now || disabled} onclick={search}>Find</Button>
	{@render children?.()}
</div>
{#if results.length}
	<ul class="mt-2 divide-y divide-line overflow-hidden rounded-control border border-line bg-surface text-sm">
		{#each results as r, i (i)}
			<li><button type="button" class="block min-h-11 w-full px-3 py-2 text-left hover:bg-canvas" onclick={() => choose(r)}>{r.label}</button></li>
		{/each}
	</ul>
{:else if noMatch}<p class="mt-2 text-sm text-ink-muted" role="status">{nothing}</p>{/if}
