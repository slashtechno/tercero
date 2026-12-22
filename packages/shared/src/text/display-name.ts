import { roleInfo, roles } from '../registries/roles.ts';

const staffNames = new Set([
	'staff',
	...roles.filter((r) => r !== 'MEMBER').map((r) => roleInfo[r].label.toLowerCase()),
]);

/** "Admin" or "Moderator" as a display name reads as a role, not a person, so nobody can have it. */
export const isStaffName = (name: string) => staffNames.has(name.trim().toLowerCase());

/**
 * Default display name for a new account: "Ana R." (first name + last initial). Members can change it in
 * Me → Settings. Full first/last names are private (only the user and admins see them).
 */
export function defaultDisplayName(p: {
	firstName?: string;
	lastName?: string;
	username?: string;
}): string {
	const first = p.firstName?.trim();
	const lastInitial = p.lastName?.trim().charAt(0);
	const username = p.username?.trim();
	if (first && !isStaffName(first)) {
		return lastInitial ? `${first} ${lastInitial.toUpperCase()}.` : first;
	}
	// Never the email: its first part often names the person. They can pick a name in Me → Settings.
	return username && !isStaffName(username) ? username : 'Member';
}
