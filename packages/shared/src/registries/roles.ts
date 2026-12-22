/**
 * The one role axis. Communities (cities) carry no permissions: a MODERATOR moderates every community.
 * `roleInfo` is shown in the admin role picker and generated into docs/api.md.
 */
export const roles = ['MEMBER', 'MODERATOR', 'ADMIN'] as const;
export type Role = (typeof roles)[number];

export const roleRank: Record<Role, number> = { MEMBER: 0, MODERATOR: 1, ADMIN: 2 };

export const roleInfo: Record<Role, { label: string; can: string }> = {
	MEMBER: {
		label: 'Member',
		can: 'Suggest places and updates, upload photos, check in, favorite, follow communities.',
	},
	MODERATOR: {
		label: 'Moderator',
		can: 'Everything a member can, in every community: review suggestions and photos, edit, close, archive and merge places, view history, export CSV. The only things a moderator cannot take back are a deleted or rejected photo and a merge.',
	},
	ADMIN: {
		label: 'Admin',
		can: 'Everything a moderator can, plus create/edit/delete communities, manage categories and tags, set roles, and permanently delete places.',
	},
};
