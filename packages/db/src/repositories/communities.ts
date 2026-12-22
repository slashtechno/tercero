import type { CommunityInput, CommunityPatch } from '@tercero/shared';
import type { Db } from '../client.ts';
import { Prisma } from '../generated/client.ts';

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
		/** Every community with what an admin needs to judge its state. `gaps` counts published places with that problem. */
		async listForAdmin() {
			const yearAgo = new Date(Date.now() - 365 * 24 * 3600_000);
			const countPlaces = async (where: Prisma.PlaceWhereInput) => {
				const rows = await db.place.groupBy({ by: ['communityId'], where, _count: { _all: true } });
				return new Map(rows.map((r) => [r.communityId, r._count._all]));
			};
			const live = { status: 'PUBLISHED' } as const;
			const [rows, published, noHours, noAddress, notConfirmed] = await Promise.all([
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
				countPlaces(live),
				countPlaces({ ...live, hours: { equals: Prisma.DbNull } }),
				countPlaces({ ...live, address: '' }),
				countPlaces({ ...live, OR: [{ verifiedAt: null }, { verifiedAt: { lt: yearAgo } }] }),
			]);
			return rows.map((c) => ({
				...c,
				published: published.get(c.id) ?? 0,
				gaps: {
					noHours: noHours.get(c.id) ?? 0,
					noAddress: noAddress.get(c.id) ?? 0,
					notConfirmed: notConfirmed.get(c.id) ?? 0,
				},
			}));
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
		countWaiting(id: string) {
			return db.suggestion.count({ where: { communityId: id, status: 'PENDING' } });
		},
		/** Throws while the city has places (`Restrict` in the schema). `deleteCommunity` in core checks first. */
		delete(id: string) {
			return db.community.delete({ where: { id } });
		},
	};
}
