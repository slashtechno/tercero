<script lang="ts">
// Me → Settings, last on the page. Deleting also removes the account at the auth vendor (server side).
import { goto } from '$app/navigation';
import { api, unwrap } from '$lib/api/client.ts';
import { session } from '$lib/auth';
import { Button, toasts } from '$ui';

let deleting = $state(false);

async function deleteAccount() {
	if (
		!confirm(
			'Delete your account?\n\nYour name, email, saved places and follows are removed for good. Places and photos you added stay, credited to “Former member”.',
		)
	)
		return;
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
	<p class="text-xs text-ink-muted">Removes your name, email, saved places and follows, and can't be undone. Places and photos you added stay, credited to “Former member”.</p>
	<Button variant="danger" size="sm" loading={deleting} onclick={deleteAccount}>Delete my account</Button>
</section>
