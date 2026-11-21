<script lang="ts">
import { home } from '$features/communities/home.ts';
import { session } from '$lib/auth';

const { data, children } = $props();
// Remember where a signed-in person was, so opening the app returns them here.
$effect(() => {
	if (session.signedIn) home.set(data.community.slug);
});
</script>

{@render children()}
