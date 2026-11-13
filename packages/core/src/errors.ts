/** Thrown by services; the API maps `code` → HTTP status in one place (apps/api/src/http/errors.ts). */
export class DomainError extends Error {
	constructor(
		public readonly code:
			| 'NOT_FOUND'
			| 'CONFLICT'
			| 'INVALID'
			| 'FORBIDDEN'
			| 'RATE_LIMITED'
			| 'UNAVAILABLE'
			| 'ACCOUNT_DELETED',
		message: string,
		public readonly details?: unknown,
	) {
		super(message);
	}
}
