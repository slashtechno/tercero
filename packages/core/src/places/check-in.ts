import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';
import { withUserLock } from '../guards.ts';

/** One confirmation per user per place per window; keeps "verified" meaningful and the table small. */
export const CHECK_IN_WINDOW_HOURS = 20;
/** "Confirmed by N people recently" counts check-ins in this window. */
export const CHECK_IN_RECENT_DAYS = 90;

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000);

/** "I was here and the info is still accurate": records a check-in and refreshes the place's verifiedAt. */
export async function checkIn(ctx: Ctx, userId: string, placeId: string) {
	const place = await ctx.repos.places.findById(placeId);
	if (place?.status !== 'PUBLISHED') throw new DomainError('NOT_FOUND', 'Place not found');
	await withUserLock(ctx, userId, async (locked) => {
		const last = await locked.repos.checkIns.latestFor(userId, placeId);
		if (last && last.createdAt > hoursAgo(CHECK_IN_WINDOW_HOURS))
			throw new DomainError('CONFLICT', 'You already confirmed this place today');
		await locked.repos.checkIns.create(userId, placeId);
	});
	const { verifiedAt } = await ctx.repos.places.markVerified(placeId);
	return { verifiedAt, recentCheckIns: await recentCheckIns(ctx, placeId) };
}

export function recentCheckIns(ctx: Ctx, placeId: string) {
	return ctx.repos.checkIns.countSince(placeId, hoursAgo(CHECK_IN_RECENT_DAYS * 24));
}
