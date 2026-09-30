import { capacitorOrigins, corsOrigins, readVar, requireVar } from '@tercero/config';
import type { AuthProvider } from './provider.ts';
import { clerkAuthProvider } from './providers/clerk.ts';
import { devAuthProvider } from './providers/dev.ts';

/** Loopback, private-network (10/8, 172.16/12, 192.168/16) and mDNS `.local` hosts: none can be a public origin. */
export function isPrivateHost(hostname: string): boolean {
	if (hostname === 'localhost' || hostname === '[::1]' || hostname.endsWith('.local')) return true;
	const ip = hostname.match(/^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/);
	if (!ip) return false;
	const [a, b] = [Number(ip[1]), Number(ip[2])];
	return a === 127 || a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

/** True when every configured browser origin is on a private network, i.e. nothing public can reach dev auth. */
function onlyPrivateOrigins(env: NodeJS.ProcessEnv): boolean {
	return corsOrigins(env).every((o) => {
		try {
			return isPrivateHost(new URL(o).hostname);
		} catch {
			return false;
		}
	});
}

export function createAuthProvider(env: NodeJS.ProcessEnv = process.env): AuthProvider {
	const name = readVar('AUTH_PROVIDER', env);
	switch (name) {
		case 'clerk':
			return clerkAuthProvider({
				secretKey: requireVar('CLERK_SECRET_KEY', 'AUTH_PROVIDER=clerk', env),
				publishableKey: requireVar('CLERK_PUBLISHABLE_KEY', 'AUTH_PROVIDER=clerk', env),
				webhookSecret: requireVar('CLERK_WEBHOOK_SIGNING_SECRET', 'AUTH_PROVIDER=clerk', env),
				// Session tokens are accepted only from our own web origin(s) and the native app.
				authorizedParties: [...corsOrigins(env), ...capacitorOrigins],
			});
		case 'dev':
			// Fails closed: anyone can sign in as anyone, so only when every allowed origin is on a private network.
			if (readVar('NODE_ENV', env) === 'production' || !onlyPrivateOrigins(env))
				throw new Error(
					'AUTH_PROVIDER=dev is only allowed outside production with localhost or private-network API_CORS_ORIGINS — set AUTH_PROVIDER=clerk',
				);
			return devAuthProvider();
		default:
			throw new Error(`Unknown AUTH_PROVIDER "${name}"`);
	}
}
