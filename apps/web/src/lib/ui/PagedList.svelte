<script lang="ts" generics="T">
import type { Snippet } from 'svelte';
import type { Paged } from '$lib/api/paged.svelte.ts';
import Button from './Button.svelte';
import { listClass } from './classes.ts';
import EmptyState from './EmptyState.svelte';
import Loading from './Loading.svelte';
import LoadMore from './LoadMore.svelte';

// A paged list on screen: spinner, then the error or the empty message, then the rows and "Show more".
// One <li> per item; `row` draws what goes inside it. Every paged screen uses this, so they all behave alike.
let {
	list,
	row,
	key = (item: T) => (item as { id: string }).id,
	empty,
	emptyAction,
	errorTitle = "Couldn't load this",
	divided = false,
	class: cls = 'grid gap-3',
}: {
	list: Paged<T>;
	row: Snippet<[T]>;
	/** Identifies a row. Defaults to `item.id`. */
	key?: (item: T) => string;
	/** Shown when there are no rows. Without it, an empty list draws nothing. */
	empty?: { title: string; body?: string };
	emptyAction?: Snippet;
	errorTitle?: string;
	/** Rows share one bordered box with lines between them, instead of separate cards. */
	divided?: boolean;
	class?: string;
} = $props();
</script>

{#if list.loading && list.items.length === 0}
	<Loading />
{:else if list.error && list.items.length === 0}
	<EmptyState title={errorTitle} body={list.error.message}>
		<Button onclick={() => list.reload()}>Retry</Button>
	</EmptyState>
{:else}
	{#if list.items.length === 0}
		{#if empty && !list.hasMore}<EmptyState title={empty.title} body={empty.body}>{@render emptyAction?.()}</EmptyState>{/if}
	{:else}
		<ul class={divided ? listClass : cls}>
			{#each list.items as item (key(item))}<li>{@render row(item)}</li>{/each}
		</ul>
	{/if}
	<LoadMore hasMore={list.hasMore} busy={list.busy} onclick={() => list.more()} />
{/if}
