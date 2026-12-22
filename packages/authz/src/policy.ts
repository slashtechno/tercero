import { type Role, roleRank } from '@tercero/shared';

/**
 * Authorization, all of it. Tiers gate by role (the API mounts /staff behind MODERATOR and /admin behind
 * ADMIN); the one rule about ownership, that only the sender withdraws a suggestion, is in core. The web calls the same functions to
 * show/hide UI — never as the only check.
 */

/** What every authenticated request knows about the caller. Built once per request by the API. */
export type Principal = { userId: string; role: Role };

export function hasRole(p: Principal | null | undefined, role: Role): boolean {
	return !!p && roleRank[p.role] >= roleRank[role];
}
