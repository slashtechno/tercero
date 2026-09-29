import type { CommunityInput, CommunityRole } from '@tercero/shared';
import type { Db } from '../client.ts';

function toRow(input: CommunityInput) {
	return {
		slug: input.slug,
		name: input.name,
		description: input.description,
		lat: input.center.lat,
		lng: input.center.lng,
		radiusKm: input.radiusKm,
	};
}

export function communitiesRepo(db: Db) {
	return {
		list() {
			return db.community.findMany({
				orderBy: { name: 'asc' },
				include: { _count: { select: { places: true } } },
			});
		},
		findBySlug(slug: string) {
			return db.community.findUnique({ where: { slug } });
		},
		findById(id: string) {
			return db.community.findUnique({ where: { id } });
		},
		create(input: CommunityInput) {
			return db.community.create({ data: toRow(input) });
		},
		update(id: string, input: Partial<CommunityInput>) {
			const data = {
				...(input.slug !== undefined && { slug: input.slug }),
				...(input.name !== undefined && { name: input.name }),
				...(input.description !== undefined && { description: input.description }),
				...(input.center && { lat: input.center.lat, lng: input.center.lng }),
				...(input.radiusKm !== undefined && { radiusKm: input.radiusKm }),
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
		listMembers(communityId: string) {
			return db.communityMembership.findMany({
				where: { communityId },
				include: { user: { select: { id: true, displayName: true, email: true } } },
				orderBy: { createdAt: 'asc' },
			});
		},
		upsertMembership(communityId: string, userId: string, role: CommunityRole) {
			return db.communityMembership.upsert({
				where: { userId_communityId: { userId, communityId } },
				create: { communityId, userId, role },
				update: { role },
			});
		},
		removeMembership(communityId: string, userId: string) {
			return db.communityMembership.deleteMany({ where: { communityId, userId } });
		},
	};
}
