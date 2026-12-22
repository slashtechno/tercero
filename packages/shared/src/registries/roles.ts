/**
 * The one role axis. Communities (cities) carry no permissions: a MODERATOR moderates every community.
 * `roleInfo` is shown in the admin role picker and generated into docs/roles-and-auth.md.
 */
export const roles = ['MEMBER', 'MODERATOR', 'ADMIN'] as const;
export type Role = (typeof roles)[number];

export const roleRank: Record<Role, number> = { MEMBER: 0, MODERATOR: 1, ADMIN: 2 };

export const roleInfo: Record<Role, { label: string; can: string }> = {
	MEMBER: {
		label: 'Member',
		can: 'Suggest places and changes, add photos, confirm places, and save them.',
	},
	MODERATOR: {
		label: 'Moderator',
		can: 'Review suggestions and photos, and add, edit, close, archive and merge places, in every city.',
	},
	ADMIN: {
		label: 'Admin',
		can: 'Everything a moderator can, and manage cities, categories, tags, people and maintenance, and delete places for good.',
	},
};
