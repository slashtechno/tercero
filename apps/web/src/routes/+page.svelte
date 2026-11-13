<script lang="ts">
import { goto } from '$app/navigation';
import { PUBLIC_BUILD_TARGET } from '$env/static/public';
import Landing from '$features/landing/Landing.svelte';
import { session } from '$lib/auth';

const { data } = $props();

// Signed-in users and the mobile app skip the landing page. Everyone else sees it (and search engines index it).
$effect(() => {
	if (PUBLIC_BUILD_TARGET === 'capacitor' || session.signedIn)
		goto('/explore', { replaceState: true });
});
</script>

<Landing communities={data.communities} featured={data.featured} />
