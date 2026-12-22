/**
 * Every request limit of the API: how many requests, per how long, and counted per what. The API reads this list
 * (`apps/api/src/middleware/limits.ts`) and the table in `docs/api.md` is generated from it, so change a number here only.
 *
 * A request is counted once per rule that applies to it. Over the limit, the API answers 429 `RATE_LIMITED` with a
 * `Retry-After` header. Limits that count rows (photos, check-ins) are different: they live in
 * `packages/core`.
 *
 * Many people share one IP address (a campus, an office, a phone network). So signed-in requests are counted per
 * account and never per IP. Only requests with no sign-in are counted per IP, and that limit is high on purpose.
 *
 * These limits stop floods of requests from one caller. They cannot shield Postgres itself: a counted request still
 * costs one write. For that, add a rate-limit rule in the Vercel Firewall (one is free), which acts before the API.
 */
export const rateLimitScopes = {
	'signed-out': {
		by: 'ip',
		applies: 'Every request with no sign-in',
	},
	'signed-in': {
		by: 'account',
		applies: 'Every request from a signed-in account',
	},
	'signed-in-writes': {
		by: 'account',
		applies:
			'Signed-in requests that change data (POST, PUT, PATCH, DELETE), except those of an AI app',
	},
} as const satisfies Record<string, { by: 'ip' | 'account'; applies: string }>;

export type RateLimitScope = keyof typeof rateLimitScopes;

/** What a rule counts per. */
export const rateLimitBasis = {
	ip: 'Client IP address',
	account: 'Account',
} as const;

export type RateLimitRule = {
	/** Keeps this rule's counts apart from the others in the database. */
	name: string;
	scope: RateLimitScope;
	limit: number;
	windowSeconds: number;
};

export const rateLimits: readonly RateLimitRule[] = [
	{ name: 'signed-out', scope: 'signed-out', limit: 600, windowSeconds: 60 },
	{ name: 'signed-in', scope: 'signed-in', limit: 600, windowSeconds: 60 },
	{ name: 'signed-in-writes', scope: 'signed-in-writes', limit: 40, windowSeconds: 60 },
];
