import type { EmailProvider } from '../provider.ts';

/** Development default: prints the email instead of sending it. */
export function logEmailProvider(): EmailProvider {
	return {
		name: 'log',
		async send(m) {
			console.info(`[email] to=${m.to} subject="${m.subject}"\n${m.text}`);
		},
	};
}
