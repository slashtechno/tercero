<script lang="ts">
// The main navigation: a bar at the bottom on phones, a bar across the top from `md` up. Same links in both.
// A tab that appears late (Staff, once the role loads) fades in and the others glide aside, so nothing jumps.
import { flip } from 'svelte/animate';
import { fade } from 'svelte/transition';
import { Icon } from '$ui';
import BrandLink from './BrandLink.svelte';

type Tab = { href: string; label: string; icon: string; active: boolean; badge?: number };
let { tabs }: { tabs: Tab[] } = $props();
</script>

<nav aria-label="Main" class="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface safe-bottom md:sticky md:inset-x-auto md:top-0 md:h-(--topbar-h) md:bottom-auto md:border-b md:border-t-0 md:pb-0">
	<div class="mx-auto flex max-w-6xl items-center md:h-full md:gap-1 md:px-4">
		<BrandLink class="mr-auto hidden md:flex" />
		{#each tabs as t (t.icon)}
			<a href={t.href} in:fade={{ duration: 200 }} animate:flip={{ duration: 200 }} aria-current={t.active ? 'page' : undefined} class="flex h-(--nav-h) flex-1 flex-col items-center justify-center gap-1 text-xs md:h-9 md:flex-none md:flex-row md:gap-2 md:rounded-control md:px-3 md:text-sm {t.active ? 'font-medium text-ink md:bg-surface-muted' : 'text-ink-muted hover:text-ink'}">
				<span class="relative {t.active ? 'text-brand-ink' : ''}"><Icon name={t.icon} class="size-5 md:size-4" />{#if t.badge}<span class="absolute -right-1 -top-0.5 size-2 rounded-full bg-danger"></span>{/if}</span>{t.label}{#if t.badge}<span class="sr-only">, {t.badge} new</span>{/if}
			</a>
		{/each}
	</div>
</nav>
