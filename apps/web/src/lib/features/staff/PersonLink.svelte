<script lang="ts">
// A person on a staff screen. For admins it opens everything that person did (Admin → Users).
import { hasRole } from '@tercero/authz';
import { me } from '$lib/auth/me.svelte.ts';
import { TextLink } from '$ui';
import { type Person, personName } from './person.ts';

let { person, none = 'former member' }: { person: Person | null; none?: string } = $props();
</script>

{#if !person}{none}{:else if hasRole(me.principal, 'ADMIN')}<TextLink href="/admin/users/{person.id}">{personName(person)}</TextLink>{:else}{personName(person)}{/if}
