<script lang="ts">
// Pending suggestions with multi-select for bulk approve/reject. Opening one goes to its review page.
import { staffApi } from '$features/staff/api.ts';
import type { Suggestion } from '$lib/api/types.ts';
import { Button, EmptyState, toasts } from '$ui';
import SuggestionCard from './SuggestionCard.svelte';

let { items, onchanged }: { items: Suggestion[]; onchanged: () => void } = $props();
let selected = $state<string[]>([]);
let busy = $state(false);

const toggle = (id: string) =>
	(selected = selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);

async function bulk(decision: 'APPROVED' | 'REJECTED') {
	const verb = decision === 'APPROVED' ? 'Approve and apply' : 'Reject';
	if (!confirm(`${verb} ${selected.length} suggestion(s)?`)) return;
	busy = true;
	try {
		const { results } = await staffApi.reviewBatch(selected, decision);
		const failed = results.filter((r) => !r.ok);
		toasts.push(
			failed.length ? 'error' : 'success',
			failed.length
				? `${results.length - failed.length} done, ${failed.length} failed: ${failed[0]?.error}`
				: `${results.length} done`,
		);
		selected = [];
		onchanged();
	} finally {
		busy = false;
	}
}
</script>

{#if items.length === 0}
	<EmptyState title="Queue is empty" body="Nothing pending. Nice." />
{:else}
	{#if selected.length}
		<div class="sticky top-2 z-10 mb-3 flex items-center justify-between gap-2 rounded-card border border-line bg-surface p-2 shadow-sm">
			<span class="px-2 text-sm">{selected.length} selected</span>
			<div class="flex gap-2">
				<Button size="sm" variant="danger" loading={busy} onclick={() => bulk('REJECTED')}>Reject</Button>
				<Button size="sm" loading={busy} onclick={() => bulk('APPROVED')}>Approve</Button>
			</div>
		</div>
	{/if}
	<div class="grid gap-3">
		{#each items as s (s.id)}
			<div class="flex items-center gap-3">
				<input type="checkbox" class="size-5 accent-brand" aria-label="Select" checked={selected.includes(s.id)} onchange={() => toggle(s.id)} />
				<div class="min-w-0 flex-1"><SuggestionCard suggestion={s} href="/staff/suggestions/{s.id}" /></div>
			</div>
		{/each}
	</div>
{/if}
