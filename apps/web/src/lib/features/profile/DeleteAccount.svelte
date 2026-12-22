<script lang="ts">
// Me → Settings, last on the page. Deleting also removes the account at the auth vendor (server side).
import { goto } from '$app/navigation';
import { api, unwrap } from '$lib/api/client.ts';
import { session } from '$lib/auth';
import { Button, confirmAction, toasts } from '$ui';

let deleting = $state(false);

async function deleteAccount() {
	const yes = await confirmAction({
		title: 'Delete your account?',
		body: "You can't undo this.",
		action: 'Delete account',
		tone: 'danger',
	});
	if (!yes) return;
	deleting = true;
	try {
		await unwrap(api.me.$delete());
		await session.signOut();
		toasts.push('success', 'Your account was deleted.');
		await goto('/');
	} finally {
		deleting = false;
	}
}
</script>

<section class="space-y-2 rounded-card border border-danger/40 p-4">
	<h2 class="text-sm font-medium">Delete account</h2>
	<p class="text-xs text-ink-muted">Deletes your name, email, saved places, follows and confirmations, and withdraws suggestions that are still waiting. Places and photos you added stay, credited to “Former member”.</p>
	<Button variant="danger" size="sm" loading={deleting} onclick={deleteAccount}>Delete my account</Button>
</section>
