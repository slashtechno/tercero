<script lang="ts" generics="T extends { id: string }">
// One maintenance check: the admin runs it, it walks the pages (one outside request each), lists what it found,
// and every record is deleted one at a time. "Delete all" is just that, in a loop, after one confirmation.
import { Button, Card, toasts } from '$ui';

type Page = { items: T[]; nextCursor: string | null; checked: number };
let {
	title,
	help,
	scan,
	label,
	remove,
}: {
	title: string;
	help: string;
	scan: (cursor?: string) => Promise<Page>;
	label: (item: T) => string;
	remove: (item: T) => Promise<unknown>;
} = $props();

let found = $state<T[]>([]);
let checked = $state(0);
// idle → scanning → ready → deleting → ready. One value, so a check can never overlap a delete.
let phase = $state<'idle' | 'scanning' | 'ready' | 'deleting'>('idle');
const deleting = $derived(phase === 'deleting');

async function check() {
	if (phase === 'scanning' || phase === 'deleting') return;
	phase = 'scanning';
	found = [];
	checked = 0;
	try {
		let cursor: string | undefined;
		do {
			const page = await scan(cursor);
			found.push(...page.items);
			checked += page.checked;
			cursor = page.nextCursor ?? undefined;
		} while (cursor);
		phase = 'ready';
	} catch (err) {
		phase = 'idle'; // a failed check proves nothing; run it again
		throw err;
	}
}

async function removeOne(item: T) {
	if (!confirm(`Delete ${label(item)}?`)) return;
	await remove(item);
	found = found.filter((x) => x.id !== item.id);
}

async function removeAll() {
	if (!confirm(`Delete all ${found.length} found? This can't be undone.`)) return;
	phase = 'deleting';
	let failed = 0;
	for (const item of [...found]) {
		try {
			await remove(item);
			found = found.filter((x) => x.id !== item.id);
		} catch {
			failed++; // e.g. the last admin; it stays in the list
		}
	}
	phase = 'ready';
	if (failed) toasts.push('error', `${failed} could not be deleted and are still listed.`);
}
</script>

<Card class="space-y-3">
	<div>
		<h2 class="font-medium">{title}</h2>
		<p class="text-sm text-ink-muted">{help}</p>
	</div>
	<Button variant="secondary" size="sm" loading={phase === 'scanning'} disabled={deleting} onclick={check}>
		{phase === 'ready' || deleting ? 'Check again' : 'Check now'}
	</Button>
	{#if phase === 'scanning'}
		<p class="text-sm text-ink-muted">Checked {checked} so far…</p>
	{:else if phase === 'ready' || deleting}
		{#if found.length === 0}
			<p class="text-sm text-ink-muted">Nothing to clean up. Checked {checked}.</p>
		{:else}
			<p class="text-sm">Found {found.length} of {checked} checked.</p>
			<ul class="grid gap-2">
				{#each found as item (item.id)}
					<li class="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2 text-sm">
						<span class="min-w-0 truncate">{label(item)}</span>
						<Button variant="danger" size="sm" disabled={deleting} onclick={() => removeOne(item)}>Delete</Button>
					</li>
				{/each}
			</ul>
			{#if found.length > 1}<Button variant="danger" size="sm" loading={deleting} onclick={removeAll}>Delete all {found.length}</Button>{/if}
		{/if}
	{/if}
</Card>
