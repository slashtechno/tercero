<script lang="ts">
import type { Snippet } from 'svelte';
import Icon from './Icon.svelte';

let {
	title,
	subtitle,
	back,
	actions,
}: { title: string; subtitle?: string; back?: string; actions?: Snippet } = $props();
</script>

<header class="mb-4 flex items-start justify-between gap-3">
	<div class="min-w-0">
		{#if back}<a href={back} class="-ml-2 inline-flex min-h-11 items-center gap-1 px-2 text-sm text-ink-muted"><Icon name="arrow-left" />Back</a>{/if}
		<h1 class="truncate text-2xl font-semibold tracking-tight">{title}</h1>
		{#if subtitle}<p class="mt-0.5 text-sm text-ink-muted">{subtitle}</p>{/if}
	</div>
	{#if actions}<div class="flex shrink-0 gap-2">{@render actions()}</div>{/if}
</header>
