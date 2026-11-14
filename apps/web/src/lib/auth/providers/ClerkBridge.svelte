<script lang="ts">
// Syncs Clerk's context into the vendor-neutral `session` store.
import { useClerkContext } from 'svelte-clerk/client';
import { clearOfflineCache } from '$lib/api/offline-cache.ts';
import { session } from '../session.svelte.ts';

const ctx = useClerkContext();

$effect(() => {
	if (!ctx.isLoaded) {
		session.status = 'loading';
		return;
	}
	const status = ctx.auth.userId ? 'signed-in' : 'signed-out';
	if (session.status === 'signed-in' && status === 'signed-out') clearOfflineCache();
	if (status === 'signed-out') {
		session.reset();
		return;
	}
	session.status = status;
	session.subject = ctx.auth.userId ?? null;
	session.displayName = ctx.user?.fullName ?? ctx.user?.username ?? null;
	session.getToken = async () => (await ctx.session?.getToken()) ?? null;
	session.signOut = async () => {
		await ctx.clerk?.signOut();
	};
	session.manageAccount = () => ctx.clerk?.openUserProfile();
	session.extraHeaders = () => ({});
});
</script>
