import type { CommunityInput, CommunityPatch } from '@tercero/shared';
import type { Db } from '../client.ts';

/** Maps the API shape to columns. Only the keys present are returned, so one function serves create and update. */
function toRow<T extends CommunityPatch>({ center, ...rest }: T) {
	return { ...rest, ...(center && { lat: center.lat, lng: center.lng }) };
}

export function communitiesRepo(db: Db) {
	return {
		list() {
			return db.community.findMany({
				orderBy: { name: 'asc' },
				include: { _count: { select: { places: { where: { status: 'PUBLISHED' } } } } },
			});
		},
		/** Every community with what an admin needs to judge its state. */
		async listForAdmin() {
			const [rows, unpublished] = await Promise.all([
				db.community.findMany({
					orderBy: { name: 'asc' },
					include: {
						_count: {
							select: {
								places: true,
								followers: true,
								suggestions: { where: { status: 'PENDING' } },
							},
						},
					},
				}),
				db.place.groupBy({
					by: ['communityId'],
					where: { status: { not: 'PUBLISHED' } },
					_count: { _all: true },
				}),
			]);
			const hidden = new Map(unpublished.map((u) => [u.communityId, u._count._all]));
			return rows.map((c) => ({ ...c, unpublished: hidden.get(c.id) ?? 0 }));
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
			return db.community.create({
				data: { ...toRow(input), lat: input.center.lat, lng: input.center.lng },
			});
		},
		update(id: string, input: CommunityPatch) {
			return db.community.update({ where: { id }, data: toRow(input) });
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
