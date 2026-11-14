<script lang="ts">
import '../app.css';
import { hasRole } from '@tercero/authz';
import { onMount, untrack } from 'svelte';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { inbox } from '$features/notifications/inbox.svelte.ts';
import { isNetworkError } from '$lib/api/client.ts';
import { AuthProvider, session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { initNativeShell } from '$lib/platform';
import '$lib/preferences.svelte.ts'; // applies the saved theme on every page
import { Icon, OfflineBanner, Toaster, toasts } from '$ui';

const { children } = $props();

onMount(() => {
	initNativeShell((path) => goto(path));
});

// Load the API-side principal whenever auth state settles or changes.
$effect(() => {
	const status = session.status;
	if (status === 'loading') return;
	untrack(() => {
		me.refresh();
		if (status === 'signed-in') inbox.refreshCount();
		else inbox.reset();
	});
});
// Cheap substitute for push: re-check the unread count when the app comes back to the foreground.
const onVisible = () => {
	if (document.visibilityState === 'visible' && session.signedIn) inbox.refreshCount();
};
// The one error surface for actions that fail without their own handling.
const onRejection = (e: PromiseRejectionEvent) => {
	const err = e.reason;
	let message = 'Something went wrong.';
	if (isNetworkError(err)) message = 'You’re offline — nothing was sent.';
	else if (err instanceof Error && !(err instanceof TypeError) && err.message)
		message = err.message;
	toasts.push('error', message);
};

const community = $derived(page.params.community);
// The landing page has its own header and footer, and no tab bar.
const landing = $derived(page.url.pathname === '/' || page.url.pathname === '/welcome');
const tabs = $derived([
	{ href: community ? `/c/${community}` : '/explore', label: 'Explore', icon: 'map' },
	{ href: '/me', label: 'Me', icon: 'user', badge: inbox.unread },
	...(hasRole(me.principal, 'MODERATOR')
		? [{ href: '/staff', label: 'Staff', icon: 'shield' }]
		: []),
]);
const isActive = (href: string) =>
	href === '/explore' || href.startsWith('/c/')
		? page.url.pathname === '/explore' || page.url.pathname.startsWith('/c/')
		: page.url.pathname.startsWith(href);
</script>

<svelte:document onvisibilitychange={onVisible} />
<svelte:window onunhandledrejection={onRejection} />

<AuthProvider>
	<OfflineBanner />
	{#if landing}
		{@render children()}
	{:else}
	<div class="mx-auto flex min-h-dvh max-w-2xl flex-col">
		<main class="flex-1 px-4 pb-24 pt-4">{@render children()}</main>
		<nav aria-label="Main" class="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur safe-bottom">
			<div class="mx-auto flex max-w-2xl">
				{#each tabs as t (t.href)}
					<a href={t.href} aria-current={isActive(t.href) ? 'page' : undefined} class="flex flex-1 flex-col items-center gap-0.5 py-2 text-xs {isActive(t.href) ? 'text-brand' : 'text-ink-muted'}">
						<span class="relative rounded-full px-4 py-1 {isActive(t.href) ? 'bg-brand/10' : ''}"><Icon name={t.icon} class="size-5" />{#if 'badge' in t && t.badge}<span class="absolute right-2 top-0.5 size-2.5 rounded-full bg-danger"></span>{/if}</span>{t.label}{#if 'badge' in t && t.badge}<span class="sr-only">, {t.badge} unread</span>{/if}
					</a>
				{/each}
			</div>
		</nav>
	</div>
	{/if}
	<Toaster />
</AuthProvider>
