import type { CommunityRole, GlobalRole } from '@tercero/shared';

/** What every authenticated request knows about the caller. Built once per request by the API. */
export type Principal = {
	userId: string;
	globalRole: GlobalRole;
	memberships: ReadonlyArray<{ communityId: string; role: CommunityRole }>;
};

export function communityRoleOf(p: Principal, communityId: string): CommunityRole | null {
	return p.memberships.find((m) => m.communityId === communityId)?.role ?? null;
}
