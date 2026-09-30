<script lang="ts">
import type { Snippet } from 'svelte';
import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';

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
	children,
	class: cls = '',
	...rest
}: Props = $props();

const variants = {
	primary: 'bg-brand text-white hover:bg-brand-strong',
	secondary: 'bg-surface text-ink border border-line hover:bg-surface-muted',
	ghost: 'text-ink hover:bg-surface-muted',
	danger: 'bg-danger-soft text-danger hover:bg-danger hover:text-white',
};
const sizes = {
	sm: 'min-h-10 px-3 py-1.5 text-sm',
	md: 'min-h-11 px-4 py-2.5 text-sm font-medium',
};
const base =
	'inline-flex items-center justify-center gap-2 rounded-full transition disabled:opacity-50 disabled:pointer-events-none';
const className = $derived(`${base} ${variants[variant]} ${sizes[size]} ${cls}`);
</script>

{#if href}
	<a {href} class={className} {...rest as HTMLAnchorAttributes}>{@render children()}</a>
{:else}
	<button {...rest} class={className} disabled={loading || disabled} aria-busy={loading || undefined}>
		{#if loading}<span class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"></span>{/if}
		{@render children()}
	</button>
{/if}
