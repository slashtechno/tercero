/**
 * Default PUBLIC name for a new account: "Ana R." (first name + last initial). Members can change it in
 * Me → Settings. Full first/last names are private (only the user and admins see them).
 */
export function defaultPublicName(p: {
	firstName?: string;
	lastName?: string;
	username?: string;
	email?: string;
}): string {
	const first = p.firstName?.trim();
	const lastInitial = p.lastName?.trim().charAt(0);
	if (first) return lastInitial ? `${first} ${lastInitial.toUpperCase()}.` : first;
	return p.username?.trim() || p.email?.split('@')[0] || 'Member';
}
