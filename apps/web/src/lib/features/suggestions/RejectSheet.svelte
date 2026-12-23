<script lang="ts">
// Rejecting asks for a reason here, so the review page itself needs no text box. The reason is optional.
import { Button, Field, MarkdownInput, Sheet } from '$ui';

let {
	open = $bindable(),
	note = $bindable(),
	busy,
	onreject,
}: { open: boolean; note: string; busy: boolean; onreject: () => void } = $props();
</script>

<Sheet bind:open focusField title="Reject this suggestion?">
	<Field label="Why? (optional)" hint="The person who sent it sees this, so they know what to do differently.">
		<MarkdownInput bind:value={note} maxlength={500} placeholder="It's already on the map as…" />
	</Field>
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (open = false)}>Cancel</Button>
		<Button variant="danger" class="ml-auto" loading={busy} onclick={onreject}>Reject</Button>
	{/snippet}
</Sheet>
