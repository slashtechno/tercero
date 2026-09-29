import { communityRoleRank } from '@tercero/shared';
import { communityRoleOf, type Principal } from './principal.ts';

/**
 * Every authorization decision in the app goes through `can()`.
 * Rows = actions; add one here, in `rules`, and in docs/authz.md (the table there mirrors this file).
 */
export type Action =
	| 'community:create'
	| 'community:edit'
	| 'community:delete'
	| 'community:members'
	| 'taxonomy:manage'
	| 'user:manage-roles'
	| 'place:edit'
	| 'place:archive'
	| 'place:delete'
	| 'suggestion:create'
	| 'suggestion:review'
	| 'suggestion:withdraw'
	| 'image:upload'
	| 'image:moderate'
	| 'image:delete';

export type Scope = {
	/** Community the resource belongs to. Required for every non-global action. */
	communityId?: string;
	/** Owner of the resource (suggestion submitter, image uploader). */
	ownerId?: string;
	/** Resource-specific: pending images/suggestions may be removed by their owner. */
	isPending?: boolean;
};

type Rule = (p: Principal, s: Scope) => boolean;

const atLeast =
	(role: 'MEMBER' | 'MODERATOR' | 'ADMIN'): Rule =>
	(p, s) => {
		if (!s.communityId) return false;
		const mine = communityRoleOf(p, s.communityId);
		return mine !== null && communityRoleRank[mine] >= communityRoleRank[role];
	};
const signedIn: Rule = () => true;
const owner: Rule = (p, s) => s.ownerId === p.userId;
const never: Rule = () => false;
const any =
	(...rules: Rule[]): Rule =>
	(p, s) =>
		rules.some((r) => r(p, s));

const rules: Record<Action, Rule> = {
	'community:create': never, // global admin only (handled by the global-admin short-circuit)
	'community:edit': atLeast('ADMIN'),
	'community:delete': never,
	'community:members': atLeast('ADMIN'),
	'taxonomy:manage': never,
	'user:manage-roles': never,
	'place:edit': atLeast('MODERATOR'),
	'place:archive': atLeast('MODERATOR'),
	'place:delete': never,
	'suggestion:create': signedIn,
	'suggestion:review': atLeast('MODERATOR'),
	'suggestion:withdraw': (p, s) => owner(p, s) && s.isPending === true,
	'image:upload': signedIn,
	'image:moderate': atLeast('MODERATOR'),
	'image:delete': any(atLeast('MODERATOR'), (p, s) => owner(p, s) && s.isPending === true),
};

export function can(p: Principal | null, action: Action, scope: Scope = {}): boolean {
	if (!p) return false;
	if (p.globalRole === 'ADMIN') return true;
	return rules[action](p, scope);
}

/** True if the principal has any staff role anywhere (drives "Staff" nav visibility). */
export function isStaffAnywhere(p: Principal | null): boolean {
	if (!p) return false;
	return p.globalRole === 'ADMIN' || p.memberships.some((m) => m.role !== 'MEMBER');
}

export function staffCommunityIds(p: Principal | null): string[] {
	if (!p) return [];
	return p.memberships.filter((m) => m.role !== 'MEMBER').map((m) => m.communityId);
}
