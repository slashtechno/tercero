/**
 * The auth seam. Only files under providers/ may import a vendor SDK.
 * Swapping Clerk for better-auth = add providers/better-auth.ts + one case in factory.ts.
 */
export type VerifiedSubject = { provider: string; subject: string };

/** What the auth vendor knows about a person. Names are private; the display name is derived in our DB. */
export type ExternalIdentity = {
	email?: string;
	/** True only when the vendor confirmed that the person owns `email`. It can make someone admin or give them an existing account. */
	emailVerified?: boolean;
	firstName?: string;
	lastName?: string;
	username?: string;
};

export interface AuthProvider {
	readonly name: string;
	/** The OAuth service where people let an AI app use their account. Null when there is none. */
	readonly oauthIssuer: string | null;
	/**
	 * Returns who the request is from, or null if no/invalid credentials. Never throws for bad tokens.
	 * Without `appAddress` it accepts a sign-in on our website or mobile app. With it, it accepts only the token of an AI
	 * app that the person connected, made for that address. Each kind must be refused in place of the other.
	 */
	verifyRequest(req: Request, appAddress?: string): Promise<VerifiedSubject | null>;
	/** Profile details, fetched lazily on first sight of a subject. */
	fetchIdentity(subject: string): Promise<ExternalIdentity>;

	/**
	 * Which of `subjects` the vendor still has, in as few requests as it allows (callers pass about a page's worth).
	 * Throws if any request fails, so a vendor outage can never look like "everyone was deleted". Core gives an account
	 * to a new login only when its old subject is missing here.
	 */
	existingSubjects(subjects: string[]): Promise<Set<string>>;
	/** Deletes the account at the vendor so it can no longer sign in. Succeeds if it is already gone. */
	deleteUser(subject: string): Promise<void>;
	/**
	 * Reads a message the vendor sends to our address when something changes on its side. `deleted` is the subject of an
	 * account that was just deleted there; it is missing when the message is about anything else. Null when the vendor did
	 * not sign the message, so anyone could have sent it.
	 */
	readNotice(req: Request): Promise<{ deleted?: string } | null>;
}
