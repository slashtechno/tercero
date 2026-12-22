/** A person's private name for admins, or the public one when they gave none. */
export const fullName = (u: { firstName: string; lastName: string; displayName: string }) =>
	[u.firstName, u.lastName].filter(Boolean).join(' ') || u.displayName;
