<script lang="ts">
// Prose, with the changed words marked in place. When most of it is new, marking words only makes it unreadable, so the
// old and the new version show one above the other.
import { diffWords } from 'diff';

let { before, after }: { before?: string | null; after: string | null } = $props();

/** Below this share of unchanged text, two blocks read better than one. */
const MOSTLY_NEW = 0.4;
const parts = $derived(before && after ? diffWords(before, after) : []);
const kept = $derived(
	parts.filter((p) => !p.added && !p.removed).reduce((n, p) => n + p.value.length, 0),
);
const inline = $derived(
	!!before && !!after && kept / Math.max(before.length, after.length) > MOSTLY_NEW,
);
const spacingOnly = $derived(inline && parts.every((p) => !p.added && !p.removed));
</script>

{#if before === undefined}<p class="whitespace-pre-line">{after}</p>
{:else if spacingOnly}<p class="text-ink-muted">Only the spacing changed.</p>
{:else if inline}
	<p class="whitespace-pre-line leading-relaxed">{#each parts as p, i (i)}{#if p.added}<ins class="diff-ins">{p.value}</ins>{:else if p.removed}<del class="diff-del">{p.value}</del>{:else}{p.value}{/if}{/each}</p>
{:else}
	<div class="space-y-1">
		{#if before}<p><del class="diff-del whitespace-pre-line">{before}</del></p>{/if}
		{#if after}<p><ins class="diff-ins whitespace-pre-line">{after}</ins></p>{:else}<p class="text-ink-muted">removed</p>{/if}
	</div>
{/if}
