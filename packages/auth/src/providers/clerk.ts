import { createClerkClient, type User } from '@clerk/backend';
import { isClerkAPIResponseError } from '@clerk/backend/errors';
import { verifyWebhook } from '@clerk/backend/webhooks';
import type { AuthProvider, ExternalIdentity } from '../provider.ts';

type Options = {
	secretKey: string;
	publishableKey: string;
	/** Origins whose session tokens are accepted (the token's `azp`); Clerk recommends always setting this. */
	authorizedParties?: string[];
	/** Proves that a webhook comes from Clerk. Without it every webhook is refused. */
	webhookSecret?: string;
};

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
		// A publishable key is `pk_live_` and then the address of the Clerk instance with a `$`, in base64.
		oauthIssuer: `https://${atob(opts.publishableKey.split('_')[2] ?? '').replace(/\$$/, '')}`,
		async verifyRequest(req, appAddress) {
			// The website sends the __session cookie (web SSR) or `Authorization: Bearer` (SPA / Capacitor).
			const tokenType = appAddress ? 'oauth_token' : 'session_token';
			const state = await clerk
				.authenticateRequest(req, {
					acceptsToken: tokenType,
					...(appAddress
						? { audience: appAddress }
						: { authorizedParties: opts.authorizedParties }),
				})
				.catch((err) => {
					console.warn('clerk: could not check the token', err);
					return null;
				});
			// Say why a token was refused, so a misconfigured deploy is not a silent 401.
			if (state && !state.isAuthenticated && state.reason !== 'session-token-and-uat-missing')
				console.warn(`clerk: request refused (${state.reason}). ${state.message}`);
			if (!state?.isAuthenticated) return null;
			const auth = state.toAuth();
			if (auth.tokenType !== tokenType || !auth.userId) return null;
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
		async readNotice(req) {
			if (!opts.webhookSecret) {
				console.warn('clerk: webhook refused, CLERK_WEBHOOK_SIGNING_SECRET is not set');
				return null;
			}
			try {
				const event = await verifyWebhook(req, { signingSecret: opts.webhookSecret });
				return event.type === 'user.deleted' ? { deleted: event.data.id } : {};
			} catch (err) {
				console.warn('clerk: webhook refused', err);
				return null;
			}
		},
	};
}
