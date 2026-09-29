import { readVar, requireVar } from '@tercero/config';
import type { AuthProvider } from './provider.ts';
import { clerkAuthProvider } from './providers/clerk.ts';
import { devAuthProvider } from './providers/dev.ts';

export function createAuthProvider(env: NodeJS.ProcessEnv = process.env): AuthProvider {
	const name = readVar('AUTH_PROVIDER', env);
	switch (name) {
		case 'clerk':
			return clerkAuthProvider({
				secretKey: requireVar('CLERK_SECRET_KEY', 'AUTH_PROVIDER=clerk', env),
				publishableKey: requireVar('CLERK_PUBLISHABLE_KEY', 'AUTH_PROVIDER=clerk', env),
				webhookSecret: readVar('CLERK_WEBHOOK_SIGNING_SECRET', env) ?? '',
			});
		case 'dev':
			if (readVar('NODE_ENV', env) === 'production')
				throw new Error('AUTH_PROVIDER=dev is not allowed in production');
			return devAuthProvider();
		default:
			throw new Error(`Unknown AUTH_PROVIDER "${name}"`);
	}
}
