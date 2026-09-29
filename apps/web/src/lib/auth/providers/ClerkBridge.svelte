<script lang="ts">
// Syncs Clerk's context into the vendor-neutral `session` store.
import { useClerkContext } from 'svelte-clerk/client';
import { session } from '../session.svelte.ts';

const ctx = useClerkContext();

$effect(() => {
	if (!ctx.isLoaded) {
		session.status = 'loading';
		return;
	}
	session.status = ctx.auth.userId ? 'signed-in' : 'signed-out';
	session.subject = ctx.auth.userId ?? null;
	session.displayName = ctx.user?.fullName ?? ctx.user?.username ?? null;
	session.getToken = async () => (await ctx.session?.getToken()) ?? null;
	session.signOut = async () => {
		await ctx.clerk?.signOut();
	};
	session.extraHeaders = () => ({});
});
</script>
