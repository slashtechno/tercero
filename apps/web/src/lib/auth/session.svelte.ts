/**
 * The auth seam for the web app. Feature code reads `session` and calls `signOut()`;
 * it never imports Clerk. Providers (providers/*) push state into this store.
 */
export type AuthStatus = 'loading' | 'signed-out' | 'signed-in';

class Session {
	status = $state<AuthStatus>('loading');
	/** Provider-side subject; the API maps it to the internal user id. */
	subject = $state<string | null>(null);
	displayName = $state<string | null>(null);
	getToken: () => Promise<string | null> = async () => null;
	signOut: () => Promise<void> = async () => {};
	/** Opens the provider's own account screen (email, password, devices). Null when the provider has none. */
	manageAccount: (() => void) | null = $state(null);
	/** Extra headers the provider needs (dev provider uses x-dev-user). */
	extraHeaders: () => Record<string, string> = () => ({});

	/** Back to signed out, with nothing left from the previous provider session. Providers call this on sign-out. */
	reset() {
		this.status = 'signed-out';
		this.subject = null;
		this.displayName = null;
		this.getToken = async () => null;
		this.manageAccount = null;
		this.extraHeaders = () => ({});
	}

	get signedIn() {
		return this.status === 'signed-in';
	}
}

export const session = new Session();

/** Used by the API client on every request. */
export async function authHeaders(): Promise<Record<string, string>> {
	const token = await session.getToken();
	return { ...(token && { authorization: `Bearer ${token}` }), ...session.extraHeaders() };
}
