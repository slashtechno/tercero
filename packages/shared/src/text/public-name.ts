/**
 * Default PUBLIC name for a new account: "Ana R." (first name + last initial). Members can change it in
 * Me → Settings. Full first/last names are private (only the user and admins see them).
 */
export function defaultPublicName(p: {
	firstName?: string;
	lastName?: string;
	username?: string;
}): string {
	const first = p.firstName?.trim();
	const lastInitial = p.lastName?.trim().charAt(0);
	if (first) return lastInitial ? `${first} ${lastInitial.toUpperCase()}.` : first;
	// Never the email: its first part often names the person. They can pick a name in Me → Settings.
	return p.username?.trim() || 'Member';
}
