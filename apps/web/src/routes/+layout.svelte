<script lang="ts">
import '../app.css';
import { isStaffAnywhere } from '@tercero/authz';
import { page } from '$app/state';
import { AuthProvider, session } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { Icon, Toaster } from '$ui';

const { children } = $props();

// Load the API-side principal whenever auth state flips to signed-in.
$effect(() => {
	if (session.status !== 'loading') me.refresh();
});

const community = $derived(page.params.community);
const tabs = $derived([
	{ href: community ? `/c/${community}` : '/', label: 'Explore', icon: 'map' },
	{ href: '/me', label: 'Me', icon: 'user' },
	...(isStaffAnywhere(me.principal) ? [{ href: '/staff', label: 'Staff', icon: 'shield' }] : []),
]);
const isActive = (href: string) =>
	href === '/'
		? page.url.pathname === '/' || page.url.pathname.startsWith('/c/')
		: page.url.pathname.startsWith(href);
</script>

<AuthProvider>
	<div class="mx-auto flex min-h-dvh max-w-2xl flex-col">
		<main class="flex-1 px-4 pb-24 pt-4">{@render children()}</main>
		<nav class="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur safe-bottom">
			<div class="mx-auto flex max-w-2xl">
				{#each tabs as t (t.href)}
					<a href={t.href} class="flex flex-1 flex-col items-center gap-0.5 py-2 text-xs {isActive(t.href) ? 'text-brand' : 'text-ink-muted'}">
						<Icon name={t.icon} class="size-5" />{t.label}
					</a>
				{/each}
			</div>
		</nav>
	</div>
	<Toaster />
</AuthProvider>
