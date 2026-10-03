import { createClerkClient, type User } from '@clerk/backend';
import { verifyWebhook } from '@clerk/backend/webhooks';
import type { AuthProvider, ExternalIdentity } from '../provider.ts';

type Options = {
	secretKey: string;
	publishableKey: string;
	webhookSecret: string;
	/** Origins whose session tokens are accepted (the token's `azp`); Clerk recommends always setting this. */
	authorizedParties?: string[];
};

/** The most user ids Clerk's list endpoint accepts in one `userId` filter. */
const USER_ID_FILTER_MAX = 100;

function toIdentity(u: User): ExternalIdentity {
	const email = u.primaryEmailAddress?.emailAddress ?? u.emailAddresses[0]?.emailAddress;
	return {
		email,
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
			const state = await clerk
				.authenticateRequest(req, {
					acceptsToken: 'session_token',
					authorizedParties: opts.authorizedParties,
				})
				.catch(() => null);
			if (!state?.isAuthenticated) return null;
			const auth = state.toAuth();
			if (auth.tokenType !== 'session_token' || !auth.userId) return null;
			return { provider: 'clerk', subject: auth.userId };
		},
		fetchIdentity,
		async findIdentities(subjects) {
			const found = new Map<string, ExternalIdentity>();
			for (let i = 0; i < subjects.length; i += USER_ID_FILTER_MAX) {
				const userId = subjects.slice(i, i + USER_ID_FILTER_MAX);
				const { data } = await clerk.users.getUserList({ userId, limit: userId.length });
				for (const u of data) found.set(u.id, toIdentity(u));
			}
			return found;
		},
		async parseWebhook(req) {
			const evt = await verifyWebhook(req, { signingSecret: opts.webhookSecret });
			if (evt.type === 'user.deleted' && evt.data.id)
				return { type: 'user.deleted', subject: evt.data.id };
			if (evt.type === 'user.updated') {
				const d = evt.data;
				const email = d.email_addresses.find(
					(e: { id: string }) => e.id === d.primary_email_address_id,
				)?.email_address;
				return {
					type: 'user.updated',
					subject: d.id,
					identity: {
						email,
						firstName: d.first_name ?? undefined,
						lastName: d.last_name ?? undefined,
						username: d.username ?? undefined,
						avatarUrl: d.image_url,
					},
				};
			}
			return { type: 'ignored' };
		},
	};
}
