import { PUBLIC_AUTH_PROVIDER, PUBLIC_CLERK_PUBLISHABLE_KEY } from '$env/static/public';

export type WebAuthProvider = 'clerk' | 'dev';

/**
 * Mirrors the API's AUTH_PROVIDER (a build-time value on the web). Empty means "clerk if a key is set, else dev".
 * An unknown name stops the build: it would otherwise show the dev sign-in page in production.
 */
function pickWebAuthProvider(): WebAuthProvider {
	if (PUBLIC_AUTH_PROVIDER === 'clerk' || PUBLIC_AUTH_PROVIDER === 'dev')
		return PUBLIC_AUTH_PROVIDER;
	if (PUBLIC_AUTH_PROVIDER)
		throw new Error(`Unknown PUBLIC_AUTH_PROVIDER "${PUBLIC_AUTH_PROVIDER}" (clerk or dev)`);
	return PUBLIC_CLERK_PUBLISHABLE_KEY ? 'clerk' : 'dev';
}

export const webAuthProvider: WebAuthProvider = pickWebAuthProvider();

export const clerkPublishableKey = PUBLIC_CLERK_PUBLISHABLE_KEY;
