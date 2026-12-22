<script lang="ts">
import { home } from '$features/communities/home.ts';

const { data, children } = $props();
// Opening the app again returns to this city.
$effect(() => {
	home.set(data.community.slug);
});
</script>

{@render children()}
