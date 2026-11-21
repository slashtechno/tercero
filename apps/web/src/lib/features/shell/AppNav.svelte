<script lang="ts">
// A tab that appears late (Staff, once the role loads) fades in and the others glide aside, so nothing jumps.
// The main navigation: a bar at the bottom on phones, a bar across the top from `md` up. Same links in both.
import { brand } from '@tercero/shared';
import { flip } from 'svelte/animate';
import { fade } from 'svelte/transition';
import { Icon } from '$ui';

type Tab = { href: string; label: string; icon: string; badge?: number };
let { tabs, isActive }: { tabs: Tab[]; isActive: (href: string) => boolean } = $props();
</script>

<nav aria-label="Main" class="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur safe-bottom md:sticky md:inset-x-auto md:top-0 md:h-(--topbar-h) md:bottom-auto md:border-b md:border-t-0 md:pb-0">
	<div class="mx-auto flex max-w-6xl items-center md:h-full md:gap-2 md:px-4">
		<a href="/welcome" class="mr-auto hidden items-center gap-2 font-semibold md:flex"><img src="/favicon.svg" alt="" class="size-7" />{brand.name}</a>
		{#each tabs as t (t.href)}
			{@const active = isActive(t.href)}
			<a href={t.href} in:fade={{ duration: 200 }} animate:flip={{ duration: 200 }} aria-current={active ? 'page' : undefined} class="flex h-(--nav-h) flex-1 flex-col items-center justify-center gap-0.5 text-xs md:h-auto md:flex-none md:flex-row md:gap-2 md:rounded-full md:px-4 md:py-2 md:text-sm {active ? 'text-brand-ink md:bg-brand/10' : 'text-ink-muted md:hover:bg-surface-muted'}">
				<span class="relative rounded-full px-4 py-1 md:p-0 {active ? 'bg-brand/10 md:bg-transparent' : ''}"><Icon name={t.icon} class="size-5" />{#if t.badge}<span class="absolute right-2 top-0.5 size-2.5 rounded-full bg-danger md:-right-1 md:top-0"></span>{/if}</span>{t.label}{#if t.badge}<span class="sr-only">, {t.badge} unread</span>{/if}
			</a>
		{/each}
	</div>
</nav>
