import type { EmailProvider } from '../provider.ts';

/** Resend (resend.com) via its REST API; free tier covers a small community. No SDK needed. */
export function resendEmailProvider(opts: { apiKey: string; from: string }): EmailProvider {
	return {
		name: 'resend',
		async send(m) {
			const res = await fetch('https://api.resend.com/emails', {
				method: 'POST',
				headers: { Authorization: `Bearer ${opts.apiKey}`, 'Content-Type': 'application/json' },
				body: JSON.stringify({ from: opts.from, to: [m.to], subject: m.subject, text: m.text }),
				// A review waits for this, so it must not hang.
				signal: AbortSignal.timeout(8000),
			});
			if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
		},
	};
}
