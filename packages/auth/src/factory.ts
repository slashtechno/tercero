import type { AuthProvider } from './provider.ts';
import { clerkAuthProvider } from './providers/clerk.ts';
import { devAuthProvider } from './providers/dev.ts';

export function createAuthProvider(env: NodeJS.ProcessEnv = process.env): AuthProvider {
	const name = env.AUTH_PROVIDER ?? 'dev';
	switch (name) {
		case 'clerk':
			return clerkAuthProvider({
				secretKey: required(env, 'CLERK_SECRET_KEY'),
				publishableKey: required(env, 'CLERK_PUBLISHABLE_KEY'),
				webhookSecret: env.CLERK_WEBHOOK_SIGNING_SECRET ?? '',
			});
		case 'dev':
			if (env.NODE_ENV === 'production')
				throw new Error('AUTH_PROVIDER=dev is not allowed in production');
			return devAuthProvider();
		default:
			throw new Error(`Unknown AUTH_PROVIDER "${name}"`);
	}
}

function required(env: NodeJS.ProcessEnv, key: string): string {
	const v = env[key];
	if (!v) throw new Error(`${key} is required for AUTH_PROVIDER=${env.AUTH_PROVIDER}`);
	return v;
}
