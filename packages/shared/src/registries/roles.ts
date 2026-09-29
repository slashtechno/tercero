/** Global roles apply everywhere; community roles apply inside one community. */
export const globalRoles = ['MEMBER', 'ADMIN'] as const;
export type GlobalRole = (typeof globalRoles)[number];

export const communityRoles = ['MEMBER', 'MODERATOR', 'ADMIN'] as const;
export type CommunityRole = (typeof communityRoles)[number];

/** Ordering used for "at least" comparisons. */
export const communityRoleRank: Record<CommunityRole, number> = {
	MEMBER: 0,
	MODERATOR: 1,
	ADMIN: 2,
};
