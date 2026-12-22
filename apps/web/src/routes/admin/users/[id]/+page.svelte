<script lang="ts">
import { hasRole } from '@tercero/authz';
import { roleInfo } from '@tercero/shared';
import { untrack } from 'svelte';
import { page } from '$app/state';
import { fullName } from '$features/admin/full-name.ts';
import UserAccount from '$features/admin/UserAccount.svelte';
import UserContributions from '$features/admin/UserContributions.svelte';
import { recordText } from '$features/suggestions/record.ts';
import { api, unwrap } from '$lib/api/client.ts';
import { Loaded } from '$lib/api/loaded.svelte.ts';
import { RequireRole } from '$lib/auth';
import { me } from '$lib/auth/me.svelte.ts';
import { plural } from '$lib/format/text.ts';
import { formatDate } from '$lib/format/time.ts';
import { LoadedView, PageHeader } from '$ui';

const id = $derived(page.params.id ?? '');
const loaded = new Loaded(() => unwrap(api.admin.users[':id'].$get({ param: { id } })));
const user = $derived(loaded.value);
const allowed = $derived(hasRole(me.principal, 'ADMIN'));
$effect(() => {
	void id;
	if (!allowed) return;
	untrack(() => {
		loaded.reset();
		loaded.reload();
	});
});
const facts = $derived(
	user &&
		[
			user.deletedAt ? 'Account deleted' : roleInfo[user.role].label,
			user.email,
			`joined ${formatDate(user.createdAt)}`,
			user._count.suggestions && recordText(user.record),
			user._count.favorites && `${plural(user._count.favorites, 'place')} saved`,
			user._count.follows && `follows ${plural(user._count.follows, 'city', 'cities')}`,
		].filter(Boolean),
);
</script>

<PageHeader title={user ? fullName(user) : 'Person'} subtitle={user ? `Public name: ${user.displayName}${user.publicCredit ? '' : ' (chose not to be credited)'}` : undefined} back="/admin?tab=users" backLabel="People" />

<RequireRole role="ADMIN" denied={{ title: 'Admins only' }}>
	<LoadedView of={loaded} errorTitle="Couldn't open this person" shape="detail">
		{#snippet children(user)}
		<p class="mb-4 text-sm text-ink-muted">{facts?.join(' · ')}</p>
		{#key user.id}<UserContributions {user} />{/key}
		<div class="mt-8">{#key user}<UserAccount {user} onchanged={() => loaded.reload()} />{/key}</div>
		{/snippet}
	</LoadedView>
</RequireRole>
