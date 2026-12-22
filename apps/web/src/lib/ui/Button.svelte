<script lang="ts">
import type { Snippet } from 'svelte';
import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';
import { cn, tv } from './cn.ts';
import Icon from './Icon.svelte';

// Only `type="submit"` submits a form. The browser's own default would make every Cancel button submit.
type Props = HTMLButtonAttributes & {
	variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
	size?: 'sm' | 'md';
	loading?: boolean;
	href?: string;
	children: Snippet;
};
let {
	variant = 'primary',
	size = 'md',
	loading = false,
	disabled = false,
	href,
	type = 'button',
	children,
	class: cls = '',
	...rest
}: Props = $props();

const button = tv({
	base: 'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none',
	variants: {
		variant: {
			primary: 'bg-brand text-white hover:bg-brand-strong',
			secondary: 'bg-surface text-ink border border-line hover:bg-surface-muted',
			ghost: 'text-ink hover:bg-surface-muted',
			danger:
				'border border-line bg-surface text-danger-ink hover:border-danger hover:bg-danger hover:text-white',
		},
		size: {
			// Small only with a mouse: a finger needs 44px whatever the design says.
			sm: 'min-h-11 px-3 py-1 pointer-fine:min-h-8 pointer-fine:px-2.5',
			md: 'min-h-11 px-4 py-1.5 pointer-fine:min-h-9',
		},
	},
});
const className = $derived(cn(button({ variant, size }), cls));
</script>

{#if href}
	<a {href} class={className} {...rest as HTMLAnchorAttributes}>{@render children()}</a>
{:else}
	<button {...rest} {type} class={className} disabled={loading || disabled} aria-busy={loading || undefined}>
		{#if loading}<Icon name="spinner" class="size-4 animate-spin" />{/if}
		{@render children()}
	</button>
{/if}
