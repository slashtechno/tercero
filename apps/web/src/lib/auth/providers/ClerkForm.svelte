<script lang="ts">
// Clerk's hosted sign-in / sign-up form. `next` is where the user lands afterwards.
import { SignIn, SignUp } from 'svelte-clerk/client';

let { mode, next }: { mode: 'sign-in' | 'sign-up'; next: string } = $props();
const query = $derived(`?next=${encodeURIComponent(next)}`);
</script>

{#if mode === 'sign-in'}
	<SignIn routing="hash" signUpUrl="/sign-up{query}" fallbackRedirectUrl={next} />
{:else}
	<SignUp routing="hash" signInUrl="/sign-in{query}" fallbackRedirectUrl={next} />
{/if}
