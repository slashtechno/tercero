import { capacitorOrigins, corsOrigins, readVar, requireVar } from '@tercero/config';
import type { AuthProvider } from './provider.ts';
import { clerkAuthProvider } from './providers/clerk.ts';
import { devAuthProvider } from './providers/dev.ts';

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

/** True when every configured browser origin is on this machine, i.e. nothing public can reach dev auth. */
function onlyLocalOrigins(env: NodeJS.ProcessEnv): boolean {
	return corsOrigins(env).every((o) => {
		try {
			return LOCAL_HOSTS.includes(new URL(o).hostname);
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
			// Fails closed: anyone can sign in as anyone, so only on a machine nothing public can reach.
			if (readVar('NODE_ENV', env) === 'production' || !onlyLocalOrigins(env))
				throw new Error(
					'AUTH_PROVIDER=dev is only allowed outside production with localhost API_CORS_ORIGINS — set AUTH_PROVIDER=clerk',
				);
			return devAuthProvider();
		default:
			throw new Error(`Unknown AUTH_PROVIDER "${name}"`);
	}
}
