<script lang="ts">
// Me → Settings: the sign-in account (email, password, devices) lives with the auth provider, not in this app.
// Shown only when the provider has a screen for it (Clerk does, the dev provider does not).
import { session } from '$lib/auth';
import { Button } from '$ui';
</script>

{#if session.manageAccount}
	<section class="flex items-center justify-between gap-3 rounded-card border border-line bg-surface p-4">
		<div class="min-w-0 text-sm">
			<h2 class="font-medium">Sign-in and security</h2>
			<p class="text-ink-muted">Email address, sign-in methods and signed-in devices.</p>
		</div>
		<Button size="sm" variant="secondary" onclick={() => session.manageAccount?.()}>Manage</Button>
	</section>
{/if}
