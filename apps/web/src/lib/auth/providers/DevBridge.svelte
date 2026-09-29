<script lang="ts">
// Local development: "sign in" as any name, sent to the API as `x-dev-user`.
import { onMount } from 'svelte';
import { session } from '../session.svelte.ts';
import { devSignIn } from './dev-sign-in.ts';

onMount(() => {
	const name = localStorage.getItem('tercero:dev-user');
	if (name) devSignIn(name);
	else session.status = 'signed-out';
});
</script>
