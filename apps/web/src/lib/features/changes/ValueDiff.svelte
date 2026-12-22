<script lang="ts">
// A short value, old and new. An empty old value reads as an addition, so only the new one shows.
let { before, after }: { before?: string | null; after: string | null } = $props();
</script>

{#if before === undefined}{after}
{:else}
	<span class="flex flex-wrap items-center gap-1.5">
		{#if before}<del class="diff-del">{before}</del>{/if}
		{#if after}<ins class="diff-ins">{after}</ins>{:else}<span class="text-ink-muted">removed</span>{/if}
	</span>
{/if}
