import type { CommunityInput, CommunityPatch } from '@tercero/shared';
import type { Db } from '../client.ts';

function toRow(input: CommunityInput) {
	return {
		slug: input.slug,
		name: input.name,
		description: input.description,
		lat: input.center.lat,
		lng: input.center.lng,
		radiusKm: input.radiusKm,
		timezone: input.timezone,
	};
}

export function communitiesRepo(db: Db) {
	return {
		list() {
			return db.community.findMany({
				orderBy: { name: 'asc' },
				include: { _count: { select: { places: { where: { status: 'PUBLISHED' } } } } },
			});
		},
		findBySlug(slug: string) {
			return db.community.findUnique({ where: { slug } });
		},
		/** Public "about" numbers. */
		async stats(communityId: string) {
			const [places, followers] = await Promise.all([
				db.place.count({ where: { communityId, status: 'PUBLISHED' } }),
				db.communityFollow.count({ where: { communityId } }),
			]);
			return { places, followers };
		},
		/** Top contributors by approved suggestions since `since`. */
		async leaderboard(communityId: string, since: Date, take = 10) {
			const rows = await db.suggestion.groupBy({
				by: ['submittedById'],
				where: {
					communityId,
					status: 'APPROVED',
					reviewedAt: { gte: since },
					// Members who opted out of public credit are not ranked at all.
					submittedBy: { deletedAt: null, publicCredit: true },
				},
				_count: { _all: true },
				orderBy: { _count: { submittedById: 'desc' } },
				take,
			});
			const ids = rows.flatMap((r) => (r.submittedById ? [r.submittedById] : []));
			const users = await db.user.findMany({
				where: { id: { in: ids } },
				select: { id: true, displayName: true },
			});
			return rows.flatMap((r) => {
				const user = users.find((u) => u.id === r.submittedById);
				return user ? [{ user, approved: r._count._all }] : [];
			});
		},
		/** Idempotent. */
		follow(communityId: string, userId: string) {
			return db.communityFollow.upsert({
				where: { userId_communityId: { userId, communityId } },
				create: { communityId, userId },
				update: {},
			});
		},
		isFollowing(communityId: string, userId: string) {
			return db.communityFollow
				.findUnique({ where: { userId_communityId: { userId, communityId } } })
				.then(Boolean);
		},
		unfollow(communityId: string, userId: string) {
			return db.communityFollow.deleteMany({ where: { communityId, userId } });
		},
		findById(id: string) {
			return db.community.findUnique({ where: { id } });
		},
		create(input: CommunityInput) {
			return db.community.create({ data: toRow(input) });
		},
		update(id: string, input: CommunityPatch) {
			const data = {
				...(input.slug !== undefined && { slug: input.slug }),
				...(input.name !== undefined && { name: input.name }),
				...(input.description !== undefined && { description: input.description }),
				...(input.center && { lat: input.center.lat, lng: input.center.lng }),
				...(input.radiusKm !== undefined && { radiusKm: input.radiusKm }),
				...(input.timezone !== undefined && { timezone: input.timezone }),
			};
			return db.community.update({ where: { id }, data });
		},
		countPlaces(id: string) {
			return db.place.count({ where: { communityId: id } });
		},
		/** Caller must check countPlaces() === 0 first (schema uses Restrict, so this throws otherwise). */
		delete(id: string) {
			return db.community.delete({ where: { id } });
		},
	};
}
