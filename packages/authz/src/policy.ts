import { type Role, roleRank } from '@tercero/shared';

/**
 * Authorization, all of it. Tiers gate by role (the API mounts /staff behind MODERATOR and /admin behind
 * ADMIN); the only per-resource rule is ownership of pending items. The web calls the same functions to
 * show/hide UI — never as the only check.
 */

/** What every authenticated request knows about the caller. Built once per request by the API. */
export type Principal = { userId: string; role: Role };

export function hasRole(p: Principal | null | undefined, role: Role): boolean {
	return !!p && roleRank[p.role] >= roleRank[role];
}

/** Members may withdraw/delete their own suggestions and photos while pending; moderators any. */
export function canRemovePending(
	p: Principal | null | undefined,
	item: { ownerId: string | null; isPending: boolean },
): boolean {
	if (hasRole(p, 'MODERATOR')) return true;
	return !!p && item.isPending && item.ownerId === p.userId;
}
