import { boundingBox, type PlaceListQuery, type PlaceStatus, parseLatLng } from '@tercero/shared';
import type { Db } from '../client.ts';
import type { Prisma } from '../generated/client.ts';
import { cursorArgs, toPage } from './pagination.ts';

export const placeSummarySelect = {
	id: true,
	slug: true,
	name: true,
	lat: true,
	lng: true,
	address: true,
	status: true,
	attributes: true,
	category: { select: { slug: true, name: true, icon: true } },
	tags: { select: { tag: { select: { slug: true, name: true } } } },
	images: {
		where: { status: 'APPROVED' as const },
		orderBy: { sortOrder: 'asc' as const },
		take: 1,
		select: { id: true, storageKey: true, alt: true, width: true, height: true },
	},
} satisfies Prisma.PlaceSelect;

export const placeDetailInclude = {
	category: true,
	community: { select: { id: true, slug: true, name: true } },
	tags: { include: { tag: true } },
	images: { where: { status: 'APPROVED' as const }, orderBy: { sortOrder: 'asc' as const } },
} satisfies Prisma.PlaceInclude;

/** Column values for create/update; tags handled separately. */
export type PlaceRow = {
	name: string;
	slug: string;
	categoryId: string;
	description: string;
	address: string;
	lat: number;
	lng: number;
	website: string;
	phone: string;
	attributes: Prisma.InputJsonValue;
};

function amenityFilters(raw: PlaceListQuery['amenity']): Prisma.PlaceWhereInput[] {
	const list = raw === undefined ? [] : Array.isArray(raw) ? raw : [raw];
	return list.flatMap((entry) => {
		const [key, value] = entry.split('=');
		if (!key) return [];
		const parsed = value === 'true' ? true : value === 'false' ? false : (value ?? true);
		return [{ attributes: { path: [key], equals: parsed } }];
	});
}

export function placesRepo(db: Db) {
	return {
		async list(
			communityId: string,
			q: PlaceListQuery,
			opts: { includeUnpublished?: boolean } = {},
		) {
			const near = q.near ? parseLatLng(q.near) : null;
			const box = near ? boundingBox(near, 50) : null;
			const where: Prisma.PlaceWhereInput = {
				communityId,
				...(opts.includeUnpublished ? {} : { status: 'PUBLISHED' }),
				...(q.q && { name: { contains: q.q, mode: 'insensitive' } }),
				...(q.category && { category: { slug: q.category } }),
				...(q.tag && { tags: { some: { tag: { slug: q.tag } } } }),
				...(box && {
					lat: { gte: box.minLat, lte: box.maxLat },
					lng: { gte: box.minLng, lte: box.maxLng },
				}),
				AND: amenityFilters(q.amenity),
			};
			const rows = await db.place.findMany({
				where,
				select: placeSummarySelect,
				orderBy: [{ name: 'asc' }, { id: 'asc' }],
				...cursorArgs(q.cursor, q.limit),
			});
			return toPage(rows, q.limit);
		},
		findBySlug(communityId: string, slug: string) {
			return db.place.findUnique({
				where: { communityId_slug: { communityId, slug } },
				include: placeDetailInclude,
			});
		},
		findById(id: string) {
			return db.place.findUnique({ where: { id }, include: placeDetailInclude });
		},
		slugExists(communityId: string, slug: string) {
			return db.place
				.findUnique({ where: { communityId_slug: { communityId, slug } }, select: { id: true } })
				.then(Boolean);
		},
		create(communityId: string, row: PlaceRow, tagIds: string[], createdById: string | null) {
			return db.place.create({
				data: {
					communityId,
					createdById,
					...row,
					tags: { create: tagIds.map((tagId) => ({ tagId })) },
				},
				include: placeDetailInclude,
			});
		},
		update(id: string, row: Partial<PlaceRow>, tagIds?: string[]) {
			return db.place.update({
				where: { id },
				data: {
					...row,
					...(tagIds && { tags: { deleteMany: {}, create: tagIds.map((tagId) => ({ tagId })) } }),
				},
				include: placeDetailInclude,
			});
		},
		setStatus(id: string, status: PlaceStatus) {
			return db.place.update({ where: { id }, data: { status } });
		},
		/** Hard delete. Images' storage objects must be removed by the caller first (core service). */
		delete(id: string) {
			return db.place.delete({ where: { id } });
		},
		/** Candidates for duplicate detection: same community, within a bounding box. */
		nearby(communityId: string, center: { lat: number; lng: number }, radiusKm: number) {
			const box = boundingBox(center, radiusKm);
			return db.place.findMany({
				where: {
					communityId,
					lat: { gte: box.minLat, lte: box.maxLat },
					lng: { gte: box.minLng, lte: box.maxLng },
				},
				select: { id: true, name: true, slug: true, lat: true, lng: true, status: true },
			});
		},
	};
}
