import type { EmailProvider } from '../provider.ts';

/** Development default: prints the email instead of sending it. `showAddress` is off in production, so the logs hold no member email addresses. */
export function logEmailProvider(showAddress = true): EmailProvider {
	return {
		name: 'log',
		async send(m) {
			console.info(
				`[email] to=${showAddress ? m.to : '(hidden)'} subject="${m.subject}"\n${m.text}`,
			);
		},
	};
}
