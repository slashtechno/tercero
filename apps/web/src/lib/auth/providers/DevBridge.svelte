<script lang="ts">
import { brand } from '@tercero/shared/brand';
// Local development: "sign in" as any name, sent to the API as `x-dev-user`.
import { onMount } from 'svelte';
import { dev } from '$app/environment';
import { session } from '../session.svelte.ts';
import { devSignIn } from './dev-sign-in.ts';

onMount(() => {
	if (!dev)
		console.error(`${brand.name}: dev sign-in is active in a production build. Configure Clerk.`);
	const name = localStorage.getItem(`${brand.slug}:dev-user`);
	if (name) devSignIn(name);
	else session.status = 'signed-out';
});
</script>
