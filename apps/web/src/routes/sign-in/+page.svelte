<script lang="ts">
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { safeNext, session } from '$lib/auth';
import AuthPage from '$lib/auth/AuthPage.svelte';

$effect(() => {
	if (session.signedIn) goto(safeNext(page.url), { replaceState: true });
});
</script>

<AuthPage title="Sign in" mode="sign-in" />
