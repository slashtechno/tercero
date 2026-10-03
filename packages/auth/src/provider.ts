/**
 * The auth seam. Only files under providers/ may import a vendor SDK.
 * Swapping Clerk for better-auth = add providers/better-auth.ts + one case in factory.ts.
 */
export type VerifiedSubject = { provider: string; subject: string };

/** What the auth vendor knows about a person. Names are private; the public name is derived in our DB. */
export type ExternalIdentity = {
	email?: string;
	firstName?: string;
	lastName?: string;
	username?: string;
	avatarUrl?: string;
};

export type WebhookEvent =
	| { type: 'user.updated'; subject: string; identity: ExternalIdentity }
	| { type: 'user.deleted'; subject: string }
	| { type: 'ignored' };

export interface AuthProvider {
	readonly name: string;
	/** Returns who the request is from, or null if no/invalid credentials. Never throws for bad tokens. */
	verifyRequest(req: Request): Promise<VerifiedSubject | null>;
	/** Profile details, fetched lazily on first sight of a subject. */
	fetchIdentity(subject: string): Promise<ExternalIdentity>;
	/** Like `fetchIdentity`, but null when the vendor has no such account any more. Used to catch up after missed webhooks. */
	findIdentity(subject: string): Promise<ExternalIdentity | null>;
	/** Verifies signature and normalizes the vendor webhook payload. */
	parseWebhook(req: Request): Promise<WebhookEvent>;
}
