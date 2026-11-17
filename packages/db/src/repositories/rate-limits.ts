import type { Db } from '../client.ts';
import { Prisma } from '../generated/client.ts';

/** Counters older than this past their reset are removed. */
const KEEP_AFTER_RESET_SECONDS = 3600;

/** The share of hits that also remove old counters, so the table stays small without a scheduled job. */
const CLEANUP_CHANCE = 0.01;

export type RateLimitCount = { hits: number; resetAt: Date };

export function rateLimitsRepo(db: Db) {
	return {
		/**
		 * Counts one request for `key` and returns the count in its current window. One statement, so parallel requests
		 * never lose a count. A counter whose window has ended starts again at 1.
		 */
		async hit(key: string, windowSeconds: number): Promise<RateLimitCount> {
			const rows = await db.$queryRaw<RateLimitCount[]>(Prisma.sql`
				INSERT INTO "RateLimitHit" ("key", "hits", "resetAt")
				VALUES (${key}, 1, now() + make_interval(secs => ${windowSeconds}))
				ON CONFLICT ("key") DO UPDATE SET
					"hits" = CASE WHEN "RateLimitHit"."resetAt" <= now() THEN 1 ELSE "RateLimitHit"."hits" + 1 END,
					"resetAt" = CASE WHEN "RateLimitHit"."resetAt" <= now()
						THEN now() + make_interval(secs => ${windowSeconds}) ELSE "RateLimitHit"."resetAt" END
				RETURNING "hits", "resetAt"`);
			if (Math.random() < CLEANUP_CHANCE) await this.deleteOld();
			return rows[0] as RateLimitCount;
		},
		/** Takes back one count (used when a request should not have counted). Never goes below zero. */
		async undo(key: string) {
			await db.$executeRaw`UPDATE "RateLimitHit" SET "hits" = GREATEST("hits" - 1, 0) WHERE "key" = ${key}`;
		},
		async reset(key: string) {
			await db.rateLimitHit.deleteMany({ where: { key } });
		},
		deleteOld() {
			return db.$executeRaw`DELETE FROM "RateLimitHit"
				WHERE "resetAt" < now() - make_interval(secs => ${KEEP_AFTER_RESET_SECONDS})`;
		},
	};
}
