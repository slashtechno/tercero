<script lang="ts">
import '../app.css';
import { hasRole } from '@tercero/authz';
import { onMount } from 'svelte';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { inbox } from '$features/notifications/inbox.svelte.ts';
import { AuthProvider, session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { initNativeShell } from '$lib/platform';
import { Icon, OfflineBanner, Toaster } from '$ui';

const { children } = $props();

onMount(() => {
	initNativeShell((path) => goto(path));
});

// Load the API-side principal whenever auth state flips to signed-in.
$effect(() => {
	if (session.status === 'loading') return;
	me.refresh();
	if (session.signedIn) inbox.refreshCount();
	else inbox.reset();
});
// Cheap substitute for push: re-check the unread count when the app comes back to the foreground.
const onVisible = () => {
	if (document.visibilityState === 'visible' && session.signedIn) inbox.refreshCount();
};

const community = $derived(page.params.community);
const tabs = $derived([
	{ href: community ? `/c/${community}` : '/', label: 'Explore', icon: 'map' },
	{ href: '/me', label: 'Me', icon: 'user', badge: inbox.unread },
	...(hasRole(me.principal, 'MODERATOR')
		? [{ href: '/staff', label: 'Staff', icon: 'shield' }]
		: []),
]);
const isActive = (href: string) =>
	href === '/'
		? page.url.pathname === '/' || page.url.pathname.startsWith('/c/')
		: page.url.pathname.startsWith(href);
</script>

<svelte:document onvisibilitychange={onVisible} />

<AuthProvider>
	<OfflineBanner />
	<div class="mx-auto flex min-h-dvh max-w-2xl flex-col">
		<main class="flex-1 px-4 pb-24 pt-4">{@render children()}</main>
		<nav class="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur safe-bottom">
			<div class="mx-auto flex max-w-2xl">
				{#each tabs as t (t.href)}
					<a href={t.href} class="flex flex-1 flex-col items-center gap-0.5 py-2 text-xs {isActive(t.href) ? 'text-brand' : 'text-ink-muted'}">
						<span class="relative"><Icon name={t.icon} class="size-5" />{#if 'badge' in t && t.badge}<span class="absolute -right-1.5 -top-1 size-2.5 rounded-full bg-danger" aria-label="{t.badge} unread"></span>{/if}</span>{t.label}
					</a>
				{/each}
			</div>
		</nav>
	</div>
	<Toaster />
</AuthProvider>
