/**
 * The auth seam. Only files under providers/ may import a vendor SDK.
 * Swapping Clerk for better-auth = add providers/better-auth.ts + one case in factory.ts.
 */
export type VerifiedSubject = { provider: string; subject: string };

/** What the auth vendor knows about a person. Names are private; the public name is derived in our DB. */
export type ExternalIdentity = {
	email?: string;
	/** True only when the vendor confirmed that the person owns `email`. */
	emailVerified?: boolean;
	firstName?: string;
	lastName?: string;
	username?: string;
	avatarUrl?: string;
};

export interface AuthProvider {
	readonly name: string;
	/** Returns who the request is from, or null if no/invalid credentials. Never throws for bad tokens. */
	verifyRequest(req: Request): Promise<VerifiedSubject | null>;
	/** Profile details, fetched lazily on first sight of a subject. */
	fetchIdentity(subject: string): Promise<ExternalIdentity>;

	/**
	 * Which of `subjects` the vendor still has, in as few requests as it allows (callers pass about a page's worth).
	 * Throws if any request fails, so a vendor outage can never look like "everyone was deleted".
	 */
	existingSubjects(subjects: string[]): Promise<Set<string>>;
	/** Deletes the account at the vendor so it can no longer sign in. Succeeds if it is already gone. */
	deleteUser(subject: string): Promise<void>;
}
