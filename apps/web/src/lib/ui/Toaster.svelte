<script lang="ts">
// Draws the toasts that `toasts.push` and `toasts.fail` (toast.svelte.ts) create. One per app, in the root layout.
import { Toaster } from 'svelte-sonner';
import { prefs } from '$lib/preferences.svelte.ts';
</script>

<!-- Offset keeps toasts above the bottom tab bar. -->
<Toaster position="bottom-center" theme={prefs.theme} richColors closeButton offset="5rem" mobileOffset="5rem" />
