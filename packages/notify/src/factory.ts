import { readVar, requireVar } from '@tercero/config';
import type { EmailProvider } from './provider.ts';
import { logEmailProvider } from './providers/log.ts';
import { resendEmailProvider } from './providers/resend.ts';

/** Add a provider: a file in providers/, a case here, and its variables in packages/config/src/spec.ts. */
export function createEmailProvider(env: NodeJS.ProcessEnv = process.env): EmailProvider {
	const name = readVar('EMAIL_PROVIDER', env);
	switch (name) {
		case 'log':
			return logEmailProvider(readVar('NODE_ENV', env) !== 'production');
		case 'resend':
			return resendEmailProvider({
				apiKey: requireVar('RESEND_API_KEY', env),
				from: requireVar('EMAIL_FROM', env),
			});
		default:
			throw new Error(`Unknown EMAIL_PROVIDER "${name}"`);
	}
}
