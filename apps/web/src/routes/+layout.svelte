<script lang="ts">
import '../app.css';
import type { Navigation } from '@sveltejs/kit';
import { hasRole } from '@tercero/authz';
import { onMount, untrack } from 'svelte';
import { afterNavigate, beforeNavigate, goto, onNavigate } from '$app/navigation';
import { page, updated } from '$app/state';
import CityRequest from '$features/communities/CityRequest.svelte';
import { inbox } from '$features/notifications/inbox.svelte.ts';
import AppFooter from '$features/shell/AppFooter.svelte';
import AppNav, { type Tab } from '$features/shell/AppNav.svelte';
import InstallGuide from '$features/shell/InstallGuide.svelte';
import { waiting } from '$features/staff/waiting.svelte.ts';
import { trackView } from '$lib/analytics';
import { AuthProvider, authUi, session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { setMemberCookie } from '$lib/auth/member-cookie.ts';
import { initNativeShell } from '$lib/platform';
import { install } from '$lib/platform/install.svelte.ts';
import { startOffline } from '$lib/platform/offline.ts';
import '$lib/preferences.svelte.ts'; // applies the saved theme on every page
import { ConfirmDialog, NavProgress, OfflineBanner, Toaster, toasts } from '$ui';

const { children } = $props();
const CITY = '/c/[community]/(city)';

// From one city to another the screen stays, and only its map and list change.
const sameScreen = ({ from, to }: Pick<Navigation, 'from' | 'to'>) =>
	from?.url.pathname === to?.url.pathname || (from?.route.id === CITY && to?.route.id === CITY);

// A tab or installed app that stayed open through a release still runs the old code. Its next page change is a full load,
// which brings in the new release. Changes on the same screen (typing in the search box, moving the map) never reload it.
beforeNavigate((nav) => {
	if (!updated.current || nav.willUnload || !nav.to || sameScreen(nav)) return;
	location.href = nav.to.url.href;
});

// Pages crossfade (the browser's View Transitions API; browsers without it just switch). Changes on the same page,
// like typing in the search box, do not, and neither does anyone who asked for less motion.
onNavigate((nav) => {
	const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
	if (!document.startViewTransition || sameScreen(nav) || calm) return;
	return new Promise((resolve) => {
		// Both promises reject when a newer navigation replaces this one. Nothing failed: the newer one has its own crossfade.
		const crossfade = document.startViewTransition(async () => {
			resolve();
			await nav.complete.catch(() => {});
		});
		crossfade.ready.catch(() => {});
	});
});

// Runs for the first page too. A change of the query alone (the map, the search box) is the same page.
// On the first page SvelteKit leaves `to.route.id` empty, and `from.url` too where `ssr` is off, whatever their types say.
afterNavigate(({ from, to }) => {
	if (!page.route.id || from?.url?.pathname === to?.url.pathname) return;
	trackView({ path: page.url.pathname, route: page.route.id });
});

onMount(() => {
	initNativeShell((path) => goto(path));
	install.start();
	startOffline();
});

// Load the API-side principal whenever auth state settles or changes.
$effect(() => {
	const status = session.status;
	if (status === 'loading') return;
	// When the provider did not load, the person may still have an account, so the cookie stays as it was.
	if (status !== 'unavailable') setMemberCookie(status === 'signed-in');
	untrack(() => {
		me.refresh();
		if (status === 'signed-in') inbox.refreshCount();
		else inbox.reset();
	});
});
// The dot on the Staff tab, once the role is known.
const staff = $derived(hasRole(me.principal, 'MODERATOR'));
$effect(() => {
	if (staff) waiting.refresh();
});
// Cheap substitute for push: re-check the unread count when the app comes back to the foreground.
const onVisible = () => {
	if (document.visibilityState !== 'visible') return;
	if (session.signedIn) inbox.refreshCount();
	if (staff) waiting.refresh();
	// Timers sleep in the background, so ask at once. Offline: the next check will do.
	updated.check().catch(() => {});
};
// The one error surface for actions that fail without their own handling.
const onRejection = (e: PromiseRejectionEvent) => {
	if (authUi.isLoadFailure(e.reason)) session.status = 'unavailable';
	else toasts.fail(e.reason, 'Something went wrong.');
};

const path = $derived(page.url.pathname);
const under = (...roots: string[]) => roots.some((r) => path === r || path.startsWith(`${r}/`));
const landing = $derived(path === '/' || path === '/about');
// A city puts a list and a map side by side, and has the footer in its list.
const city = $derived(page.route.id === CITY);
/** Every other page is one narrow column. */
const wide = $derived(landing || city);
const tabs = $derived<Tab[]>([
	{ href: '/c', label: 'Places', icon: 'map', active: landing || under('/c', '/add') },
	{ href: '/saved', label: 'Saved', icon: 'heart', active: under('/saved') },
	{
		href: '/me',
		label: 'You',
		icon: 'user',
		badge: inbox.unread,
		active: under('/me', '/sign-in', '/sign-up'),
	},
	...(staff
		? // Admin is reached from Staff and has no tab of its own.
			[
				{
					href: '/staff',
					label: 'Staff',
					icon: 'shield' as const,
					badge: waiting.total,
					active: under('/staff', '/admin'),
				},
			]
		: []),
	...(install.available
		? [{ label: 'Install', icon: 'download' as const, onclick: install.ask }]
		: []),
]);
</script>

<svelte:document onvisibilitychange={onVisible} />
<svelte:window onunhandledrejection={onRejection} />

<AuthProvider>
	<NavProgress />
	<OfflineBanner />
	<div class="flex min-h-dvh flex-col">
		<AppNav {tabs} />
		<!-- The space at the bottom keeps the end of the page clear of the phone tab bar. -->
		<div class="mx-auto flex w-full flex-1 flex-col px-4 pb-20 pt-4 md:pb-0 {wide ? 'max-w-6xl' : 'max-w-2xl'}">
			<main class="flex-1 {wide ? 'pb-4' : 'pb-8'}">{@render children()}</main>
			{#if !city}<AppFooter about={!landing} />{/if}
		</div>
	</div>
	<InstallGuide />
	<CityRequest />
	<ConfirmDialog />
	<Toaster />
</AuthProvider>
