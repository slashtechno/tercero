<script lang="ts">
// A thin bar at the top while a page loads. It waits 150 ms first, so fast navigations show nothing.
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import { navigating } from '$app/state';

NProgress.configure({ showSpinner: false, trickleSpeed: 200 });
$effect(() => {
	if (!navigating.to) return;
	const timer = setTimeout(() => NProgress.start(), 150);
	return () => {
		clearTimeout(timer);
		NProgress.done();
	};
});
</script>
