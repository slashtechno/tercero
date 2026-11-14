<script lang="ts">
// Me → Settings: the sign-in account (email, password, devices) lives with the auth provider, not in this app.
// Shown only when the provider has a screen for it (Clerk does, the dev provider does not).
import { session } from '$lib/auth';
import { Button, Card } from '$ui';
</script>

{#if session.manageAccount}
	<Card class="flex items-center justify-between gap-3">
		<div class="min-w-0 text-sm">
			<h2 class="font-medium">Sign-in and security</h2>
			<p class="text-ink-muted">Email address, sign-in methods and signed-in devices.</p>
		</div>
		<Button size="sm" variant="secondary" aria-label="Manage sign-in and security" onclick={() => session.manageAccount?.()}>Manage</Button>
	</Card>
{/if}
