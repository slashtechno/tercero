<script lang="ts" generics="T">
// A `Loaded` value on screen: a placeholder, then the error with Retry, or the content.
import type { ComponentProps, Snippet } from 'svelte';
import type { Loaded } from '$lib/api/loaded.svelte.ts';
import Button from './Button.svelte';
import EmptyState from './EmptyState.svelte';
import Loading from './Loading.svelte';

let {
	of,
	children,
	errorTitle = "Couldn't load this",
	shape,
}: {
	of: Loaded<T>;
	children: Snippet<[T]>;
	errorTitle?: string;
	shape?: ComponentProps<typeof Loading>['shape'];
} = $props();
</script>

{#if of.value !== null}{@render children(of.value)}
{:else if of.error}<EmptyState title={errorTitle} body={of.error}><Button onclick={() => of.reload()}>Retry</Button></EmptyState>
{:else}<Loading {shape} />{/if}
