import { type Role, roleInfo } from '@tercero/shared';
import { me } from '$lib/auth/me.svelte.ts';

export type Person = { id: string; displayName: string; role: Role };

/** A person's name on a staff screen: "you", or the display name with the role of staff beside it, "Ana R. (admin)". */
export function personName(p: Person) {
	if (p.id === me.principal?.userId) return 'you';
	return p.role === 'MEMBER'
		? p.displayName
		: `${p.displayName} (${roleInfo[p.role].label.toLowerCase()})`;
}
