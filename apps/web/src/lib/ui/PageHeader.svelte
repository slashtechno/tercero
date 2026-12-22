<script lang="ts">
import type { Snippet } from 'svelte';
import Icon from './Icon.svelte';

let {
	title,
	subtitle,
	back,
	backLabel = 'Back',
	lead,
	actions,
}: {
	title: string;
	subtitle?: string;
	back?: string;
	backLabel?: string;
	/** Something before the title, such as the category tile of a place. */
	lead?: Snippet;
	actions?: Snippet;
} = $props();
</script>

<!-- Actions sit beside the title when they fit, and wrap below it when they would squeeze it. -->
<header class="mb-4 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
	<div class="min-w-0 flex-1 basis-56">
		{#if back}<a href={back} class="-ml-2 inline-flex min-h-11 items-center gap-1 px-2 text-sm text-ink-muted hover:text-ink pointer-fine:min-h-8"><Icon name="arrow-left" />{backLabel}</a>{/if}
		<div class="flex items-center gap-3">
			{@render lead?.()}
			<div class="min-w-0">
				<h1 class="text-balance break-words text-2xl font-semibold leading-tight tracking-tight">{title}</h1>
				{#if subtitle}<p class="mt-0.5 text-sm text-ink-muted">{subtitle}</p>{/if}
			</div>
		</div>
	</div>
	{#if actions}<div class="flex shrink-0 gap-2">{@render actions()}</div>{/if}
</header>
