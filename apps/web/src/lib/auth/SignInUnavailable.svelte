<script lang="ts">
// Shown where signing in would be, when the sign-in provider did not load.
import { Button, EmptyState } from '$ui';
</script>

<EmptyState title="Sign-in isn't working right now" body="You can still browse everything. Try again in a moment."><Button onclick={() => location.reload()}>Try again</Button></EmptyState>
