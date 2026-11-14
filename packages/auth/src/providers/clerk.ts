import { createClerkClient, type User } from '@clerk/backend';
import { isClerkAPIResponseError } from '@clerk/backend/errors';
import type { AuthProvider, ExternalIdentity } from '../provider.ts';

type Options = {
	secretKey: string;
	publishableKey: string;
	/** Origins whose session tokens are accepted (the token's `azp`); Clerk recommends always setting this. */
	authorizedParties?: string[];
};

/** The origin the browser used to reach us, as seen behind a proxy such as Vercel's. */
function requestOrigin(req: Request): string {
	const host = req.headers.get('x-forwarded-host') ?? new URL(req.url).host;
	const proto = req.headers.get('x-forwarded-proto') ?? new URL(req.url).protocol.replace(':', '');
	return `${proto}://${host}`;
}

/** The most user ids Clerk's list endpoint accepts in one `userId` filter. */
const USER_ID_FILTER_MAX = 100;

function toIdentity(u: User): ExternalIdentity {
	const email = u.primaryEmailAddress?.emailAddress ?? u.emailAddresses[0]?.emailAddress;
	return {
		email,
		emailVerified: u.primaryEmailAddress?.verification?.status === 'verified',
		firstName: u.firstName ?? undefined,
		lastName: u.lastName ?? undefined,
		username: u.username ?? undefined,
		avatarUrl: u.imageUrl,
	};
}

export function clerkAuthProvider(opts: Options): AuthProvider {
	const clerk = createClerkClient({
		secretKey: opts.secretKey,
		publishableKey: opts.publishableKey,
	});
	async function fetchIdentity(subject: string): Promise<ExternalIdentity> {
		return toIdentity(await clerk.users.getUser(subject));
	}
	return {
		name: 'clerk',
		async verifyRequest(req) {
			// Accepts either the __session cookie (web SSR) or `Authorization: Bearer` (SPA / Capacitor).
			// The site's own origin is always allowed. On Vercel the site and API share it, and the platform cannot
			// always tell us which of the project's domains people use.
			const parties = [...(opts.authorizedParties ?? []), requestOrigin(req)];
			const state = await clerk
				.authenticateRequest(req, { acceptsToken: 'session_token', authorizedParties: parties })
				.catch(() => null);
			// Say why a token was refused, so a misconfigured deploy is not a silent 401.
			if (state && !state.isAuthenticated && state.reason !== 'session-token-and-uat-missing')
				console.warn(`clerk: request refused (${state.reason}). ${state.message}`);
			if (!state?.isAuthenticated) return null;
			const auth = state.toAuth();
			if (auth.tokenType !== 'session_token' || !auth.userId) return null;
			return { provider: 'clerk', subject: auth.userId };
		},
		fetchIdentity,
		async existingSubjects(subjects) {
			const found = new Set<string>();
			for (let i = 0; i < subjects.length; i += USER_ID_FILTER_MAX) {
				const userId = subjects.slice(i, i + USER_ID_FILTER_MAX);
				const { data } = await clerk.users.getUserList({ userId, limit: userId.length });
				for (const u of data) found.add(u.id);
			}
			return found;
		},
		async deleteUser(subject) {
			try {
				await clerk.users.deleteUser(subject);
			} catch (err) {
				if (!(isClerkAPIResponseError(err) && err.status === 404)) throw err;
			}
		},
	};
}
