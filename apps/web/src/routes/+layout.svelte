<script lang="ts">
import '../app.css';
import { hasRole } from '@tercero/authz';
import { onMount, untrack } from 'svelte';
import { goto, onNavigate } from '$app/navigation';
import { page } from '$app/state';
import { home } from '$features/communities/home.ts';
import { inbox } from '$features/notifications/inbox.svelte.ts';
import AppNav from '$features/shell/AppNav.svelte';
import { isNetworkError } from '$lib/api/client.ts';
import { AuthProvider, session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { initNativeShell } from '$lib/platform';
import '$lib/preferences.svelte.ts'; // applies the saved theme on every page
import { NavProgress, OfflineBanner, Toaster, toasts } from '$ui';

const { children } = $props();

// Pages crossfade (the browser's View Transitions API; browsers without it just switch). Changes on the same page,
// like typing in the search box, do not, and neither does anyone who asked for less motion.
onNavigate((nav) => {
	const same = nav.from?.url.pathname === nav.to?.url.pathname;
	const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
	if (!document.startViewTransition || same || calm) return;
	return new Promise((resolve) => {
		document.startViewTransition(async () => {
			resolve();
			// Rejects when a newer navigation replaces this one. Nothing failed: the newer one has its own crossfade.
			await nav.complete.catch(() => {});
		});
	});
});

onMount(() => {
	initNativeShell((path) => goto(path));
});

// Load the API-side principal whenever auth state settles or changes.
$effect(() => {
	const status = session.status;
	if (status === 'loading') return;
	untrack(() => {
		// Signed out (or the sign-in expired): `/` shows the landing page again. A stale cookie may just have
		// redirected this visit away from it, so go back.
		if (status === 'signed-out' && home.undoStaleBounce()) goto('/', { replaceState: true });
		if (status === 'signed-in') home.clearBounce();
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
	if (isNetworkError(err)) message = "You're offline. Nothing was sent.";
	else if (err instanceof Error && !(err instanceof TypeError) && err.message)
		message = err.message;
	toasts.push('error', message);
};

const community = $derived(page.params.community);
// The landing page has its own header and footer, and no tab bar.
const landing = $derived(page.url.pathname === '/' || page.url.pathname === '/welcome');
// The community map and list sit side by side on a wide screen. Every other page is one narrow column.
const wide = $derived(page.route.id === '/c/[community]');
const tabs = $derived([
	{
		href: community ? `/c/${community}` : '/explore',
		label: 'Explore',
		icon: 'map',
	},
	{ href: '/me', label: 'Me', icon: 'user', badge: inbox.unread },
	...(hasRole(me.principal, 'MODERATOR')
		? [{ href: '/staff', label: 'Staff', icon: 'shield' }]
		: []),
]);
const isActive = (href: string) =>
	href === '/explore' || href.startsWith('/c/')
		? page.url.pathname === '/explore' || page.url.pathname.startsWith('/c/')
		: page.url.pathname.startsWith(href) ||
			// Admin is reached from Staff and has no tab of its own.
			(href === '/staff' && page.url.pathname.startsWith('/admin'));
</script>

<svelte:document onvisibilitychange={onVisible} />
<svelte:window onunhandledrejection={onRejection} />

<AuthProvider>
	<NavProgress />
	<OfflineBanner />
	{#if landing}
		{@render children()}
	{:else}
	<div class="flex min-h-dvh flex-col">
		<AppNav {tabs} {isActive} />
		<main class="mx-auto w-full flex-1 px-4 pb-24 pt-4 md:pb-8 {wide ? 'max-w-6xl' : 'max-w-2xl'}">{@render children()}</main>
	</div>
	{/if}
	<Toaster />
</AuthProvider>
