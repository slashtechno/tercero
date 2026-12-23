import type { AuthProvider } from '../provider.ts';

/**
 * Local development / tests only. Identify as anyone with `x-dev-user: <subject>`.
 * The factory refuses to construct this in production.
 */
export function devAuthProvider(): AuthProvider {
	return {
		name: 'dev',
		oauthIssuer: null,
		async verifyRequest(req) {
			const subject = req.headers.get('x-dev-user');
			return subject ? { provider: 'dev', subject } : null;
		},
		async fetchIdentity(subject) {
			return { firstName: subject, email: `${subject}@dev.local` };
		},
		async existingSubjects(subjects) {
			return new Set(subjects);
		},
		async deleteUser() {},
		async readNotice() {
			return null;
		},
	};
}
