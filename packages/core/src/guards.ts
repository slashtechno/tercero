import type { Ctx } from './context.ts';
import { DomainError } from './errors.ts';

/** Refuses when photo storage is turned off. `message` says what the caller cannot do without it. */
export function assertStorageOn(ctx: Ctx, message: string) {
	if (!ctx.storage.available) throw new DomainError('UNAVAILABLE', message);
}

/** Caps how much a member may have waiting for review at once (cheap abuse limit; no in-memory rate limiter). */
export function assertUnderQuota(count: number, max: number, what: string) {
	if (count >= max)
		throw new DomainError(
			'RATE_LIMITED',
			`You have ${max} ${what} waiting for review. Please try again once some are reviewed.`,
		);
}
