<script lang="ts">
// A person's public name on a staff screen. For admins it opens everything that person did (Admin → Users).
import { hasRole } from '@tercero/authz';
import { me } from '$lib/auth/me.svelte.ts';
import { TextLink } from '$ui';

let {
	person,
	none = 'former member',
}: { person: { id: string; displayName: string } | null; none?: string } = $props();
</script>

{#if !person}{none}{:else if hasRole(me.principal, 'ADMIN')}<TextLink href="/admin/users/{person.id}">{person.displayName}</TextLink>{:else}{person.displayName}{/if}
