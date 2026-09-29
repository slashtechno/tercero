import { PUBLIC_AUTH_PROVIDER, PUBLIC_CLERK_PUBLISHABLE_KEY } from '$env/static/public';

export type WebAuthProvider = 'clerk' | 'dev';

/** Mirrors the API's AUTH_PROVIDER. `dev` is only honored when no Clerk key is configured. */
export const webAuthProvider: WebAuthProvider =
	PUBLIC_AUTH_PROVIDER === 'clerk' ||
	(PUBLIC_AUTH_PROVIDER !== 'dev' && PUBLIC_CLERK_PUBLISHABLE_KEY)
		? 'clerk'
		: 'dev';

export const clerkPublishableKey = PUBLIC_CLERK_PUBLISHABLE_KEY;
