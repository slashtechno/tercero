<script lang="ts">
// What a screen shows while its data loads: grey blocks shaped like the content, so the page does not jump when the
// data arrives. Pick the shape of the screen that is loading. Inside a button, use `Button loading` instead.
//   list    rows with a picture and two lines (place lists, queues)
//   form    a stack of labelled fields (the place form, settings)
//   detail  a card of text lines (one suggestion, one account)
let { shape = 'list', rows = 4 }: { shape?: 'list' | 'form' | 'detail'; rows?: number } = $props();
const block = 'rounded bg-surface-muted';
</script>

<div role="status" aria-label="Loading" class="animate-pulse space-y-3 motion-reduce:animate-none">
	{#if shape === 'list'}
		{#each { length: rows } as _, i (i)}
			<div class="flex items-center gap-3 rounded-card border border-line bg-surface p-3">
				<div class="size-10 shrink-0 rounded-control bg-surface-muted"></div>
				<div class="min-w-0 flex-1 space-y-2">
					<div class="h-4 w-2/3 {block}"></div>
					<div class="h-3 w-1/2 {block}"></div>
				</div>
			</div>
		{/each}
	{:else if shape === 'form'}
		{#each { length: rows } as _, i (i)}
			<div class="space-y-2">
				<div class="h-3 w-24 {block}"></div>
				<div class="h-9 rounded-control bg-surface-muted"></div>
			</div>
		{/each}
	{:else}
		<div class="space-y-3 rounded-card border border-line bg-surface p-4">
			<div class="h-5 w-1/2 {block}"></div>
			{#each { length: rows } as _, i (i)}<div class="h-3 {i % 2 ? 'w-5/6' : 'w-full'} {block}"></div>{/each}
		</div>
	{/if}
	<span class="sr-only">Loading</span>
</div>
