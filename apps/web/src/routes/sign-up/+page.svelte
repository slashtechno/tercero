<script lang="ts">
import { SignUp } from 'svelte-clerk/client';
import { webAuthProvider } from '$lib/auth';
import { PageHeader } from '$ui';
</script>

<PageHeader title="Create account" back="/" />
{#if webAuthProvider === 'clerk'}<SignUp routing="hash" signInUrl="/sign-in" />{:else}<p class="text-sm">In development, just <a class="text-brand underline" href="/sign-in">sign in</a> with any name.</p>{/if}
