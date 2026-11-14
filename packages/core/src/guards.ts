import { type Ctx, scopedCtx } from './context.ts';
import { DomainError } from './errors.ts';

/** Refuses when photo storage is turned off. `message` says what the caller cannot do without it. */
export function assertStorageOn(ctx: Ctx, message: string) {
	if (!ctx.storage.available) throw new DomainError('UNAVAILABLE', message);
}

/**
 * Runs `fn` with one member's other requests held back. A count-then-write rule (a cap, one check-in a day) is
 * only safe this way: two requests at once would both pass the count. `fn` gets a context bound to the
 * transaction, so use it for every read and write inside. The lock is a write to the member's row, which
 * Postgres holds until the transaction ends.
 */
export function withUserLock<T>(
	ctx: Ctx,
	userId: string,
	fn: (locked: Ctx) => Promise<T>,
): Promise<T> {
	return ctx.db.$transaction(async (tx) => {
		await tx.user.update({ where: { id: userId }, data: { updatedAt: new Date() } });
		return fn(scopedCtx(ctx, tx));
	});
}

/** Caps how much a member may have waiting for review at once (cheap abuse limit; no in-memory rate limiter). */
export function assertUnderQuota(count: number, max: number, what: string) {
	if (count >= max)
		throw new DomainError(
			'RATE_LIMITED',
			`You have ${max} ${what} waiting for review. Please try again once some are reviewed.`,
		);
}
