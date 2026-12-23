import {
	boundingBox,
	type PlaceDetails,
	type PlaceListQuery,
	type PlaceStatus,
	type PlaceTextField,
} from '@tercero/shared';
import type { Db } from '../client.ts';
import type { Prisma } from '../generated/client.ts';
import { createdAtWindow, toDatePage } from './pagination.ts';

export const placeSummarySelect = {
	id: true,
	slug: true,
	name: true,
	lat: true,
	lng: true,
	address: true,
	status: true,
	attributes: true,
	hours: true,
	verifiedAt: true,
	categorySlug: true,
	community: { select: { slug: true, name: true, timezone: true } },
	images: {
		where: { status: 'APPROVED' as const },
		orderBy: { sortOrder: 'asc' as const },
		take: 1,
		select: { id: true, storageKey: true, alt: true, width: true, height: true },
	},
} satisfies Prisma.PlaceSelect;

export const placeDetailInclude = {
	community: { select: { id: true, slug: true, name: true, timezone: true } },
	mergedInto: { select: { slug: true, community: { select: { slug: true } } } },
	images: { where: { status: 'APPROVED' as const }, orderBy: { sortOrder: 'asc' as const } },
} satisfies Prisma.PlaceInclude;

/** Column values for create and update. */
export type PlaceRow = Pick<PlaceDetails, PlaceTextField | 'categorySlug'> & {
	slug: string;
	lat: number;
	lng: number;
	attributes: Prisma.InputJsonValue;
	/** Prisma.DbNull clears the hours (unknown). */
	hours: Prisma.InputJsonValue | typeof Prisma.DbNull;
};

/** Turns user input into a prefix tsquery: `corner caf` → `corner:* & caf:*`. Empty → null. */
export function toPrefixTsQuery(q: string): string | null {
	const terms = q.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
	return terms.length
		? terms
				.slice(0, 8)
				.map((t) => `${t}:*`)
				.join(' & ')
		: null;
}

const mustHave = (has: PlaceListQuery['has']): Prisma.PlaceWhereInput[] =>
	[has ?? []].flat().map((key) => ({ attributes: { path: [key], equals: true } }));

/** The filters the database applies. `q` and `openNow` are applied by the caller (full-text ids, hours in memory). */
type PlaceFilters = Pick<PlaceListQuery, 'category' | 'has'>;

/** `status` is PUBLISHED unless staff ask for another one. */
export type ListOptions = { status?: PlaceStatus | 'ALL'; ids?: string[] };

/** `ids` restricts to full-text matches when a search is active. `communityId` undefined lists every community. */
function listWhere(
	communityId: string | undefined,
	q: PlaceFilters,
	opts: ListOptions,
): Prisma.PlaceWhereInput {
	const { status = 'PUBLISHED' } = opts;
	return {
		...(communityId && { communityId }),
		...(status !== 'ALL' && { status }),
		...(opts.ids && { id: { in: opts.ids } }),
		...(q.category && { categorySlug: q.category }),
		AND: mustHave(q.has),
	};
}

export function placesRepo(db: Db) {
	return {
		/** Every place matching the filters, reduced to what ordering them needs; the caller sorts and pages. */
		rankable(communityId: string | undefined, q: PlaceFilters, opts: ListOptions = {}) {
			return db.place.findMany({
				where: listWhere(communityId, q, opts),
				select: {
					id: true,
					lat: true,
					lng: true,
					hours: true,
					attributes: true,
					verifiedAt: true,
					community: { select: { timezone: true } },
				},
			});
		},
		/** What decides which filters are worth offering. */
		filterable(communityId: string) {
			return db.place.findMany({
				where: { communityId, status: 'PUBLISHED' },
				select: { categorySlug: true, attributes: true, hours: true },
			});
		},
		/** Every place matching the filters as a map pin: just enough to draw and name it. The caller filters by hours and caps the count. */
		pins(communityId: string | undefined, q: PlaceFilters, opts: ListOptions = {}, take?: number) {
			return db.place.findMany({
				where: listWhere(communityId, q, opts),
				select: {
					id: true,
					slug: true,
					name: true,
					lat: true,
					lng: true,
					hours: true,
					categorySlug: true,
					community: { select: { slug: true, timezone: true } },
				},
				orderBy: [{ name: 'asc' }, { id: 'asc' }],
				take,
			});
		},
		/** Full summaries for one page of ids, in the order given. */
		async summaries(ids: string[]) {
			const rows = await db.place.findMany({
				where: { id: { in: ids } },
				select: placeSummarySelect,
			});
			const byId = new Map(rows.map((r) => [r.id, r]));
			return ids.flatMap((id) => byId.get(id) ?? []);
		},
		/** Every full-text match (generated `searchVector` column) with its rank. The only raw SQL in the app. */
		async search(
			communityId: string | undefined,
			q: string,
		): Promise<{ id: string; rank: number }[]> {
			const tsq = toPrefixTsQuery(q);
			if (!tsq) return [];
			return db.$queryRaw<{ id: string; rank: number }[]>`
				SELECT id, ts_rank("searchVector", query) AS rank
				FROM "Place", to_tsquery('simple', fold_accents(${tsq})) AS query
				WHERE (${communityId ?? null}::text IS NULL OR "communityId" = ${communityId ?? null}) AND "searchVector" @@ query`;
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
		/** Whether a place in this city other than `exceptId` has this address. */
		slugTaken(communityId: string, slug: string, exceptId?: string) {
			return db.place.count({ where: { communityId, slug, NOT: { id: exceptId } } }).then(Boolean);
		},
		// Nested writes run in a transaction on one connection, where Prisma would load an `include` with parallel
		// queries (pg deprecation warning). So write, then re-read. Inside a caller's own
		// transaction (approving a suggestion) the re-read shares its connection, and the warning is harmless.
		async create(communityId: string, row: PlaceRow, createdById: string | null) {
			const { id } = await db.place.create({
				data: { communityId, createdById, ...row },
				select: { id: true },
			});
			return db.place.findUniqueOrThrow({ where: { id }, include: placeDetailInclude });
		},
		/** The suggestions about a place are filed under its city, so they follow it to another one. */
		async update(id: string, row: Partial<PlaceRow> & { communityId: string; verifiedAt?: Date }) {
			const { communityId } = row;
			await db.place.update({
				where: { id },
				data: {
					...row,
					suggestions: {
						updateMany: { where: { communityId: { not: communityId } }, data: { communityId } },
					},
				},
				select: { id: true },
			});
			return db.place.findUniqueOrThrow({ where: { id }, include: placeDetailInclude });
		},
		setStatus(id: string, status: PlaceStatus) {
			return db.place.update({ where: { id }, data: { status } });
		},
		markVerified(id: string, at = new Date()) {
			return db.place.update({
				where: { id },
				data: { verifiedAt: at },
				select: { verifiedAt: true },
			});
		},
		/**
		 * Moves everything attached to `sourceId` onto `targetId` in one transaction, then removes the source
		 * with a pointer to the target (old links redirect). Favorites are unioned.
		 */
		mergeInto(sourceId: string, targetId: string) {
			return db.$transaction(async (tx) => {
				const favs = await tx.favorite.findMany({ where: { placeId: sourceId } });
				await tx.favorite.createMany({
					data: favs.map((f) => ({ userId: f.userId, placeId: targetId, createdAt: f.createdAt })),
					skipDuplicates: true,
				});
				await tx.favorite.deleteMany({ where: { placeId: sourceId } });
				// After the photos that the target has, so its cover stays.
				const { _max } = await tx.placeImage.aggregate({
					where: { placeId: targetId },
					_max: { sortOrder: true },
				});
				await tx.placeImage.updateMany({
					where: { placeId: sourceId },
					data: { placeId: targetId, sortOrder: { increment: (_max.sortOrder ?? -1) + 1 } },
				});
				await tx.checkIn.updateMany({ where: { placeId: sourceId }, data: { placeId: targetId } });
				await tx.suggestion.updateMany({
					where: { placeId: sourceId },
					data: { placeId: targetId },
				});
				return tx.place.update({
					where: { id: sourceId },
					data: { status: 'REMOVED', mergedIntoId: targetId },
				});
			});
		},
		/** Every place one person added, in any status, newest first (admin user page). */
		async listCreatedBy(userId: string, q: { cursor?: string; limit: number }) {
			const rows = await db.place.findMany({
				...createdAtWindow<Prisma.PlaceWhereInput>(q, 'desc', { createdById: userId }),
				select: { ...placeSummarySelect, createdAt: true },
			});
			return toDatePage(rows, q.limit);
		},
		/** Rows for CSV export (staff). Includes unpublished places; the caller filters columns. */
		exportRows(communityId: string) {
			return db.place.findMany({
				where: { communityId },
				orderBy: [{ name: 'asc' }, { id: 'asc' }],
			});
		},
		/** Hard delete. The caller reads the photo keys first and deletes the files after (`deletePlace` in core). */
		delete(id: string) {
			return db.place.delete({ where: { id } });
		},
		/** Where every place is, in any status. Listed ones first, so they get the plain address in a city they move to. */
		pinsOfAll() {
			return db.place.findMany({
				select: { id: true, name: true, lat: true, lng: true, communityId: true },
				orderBy: [{ status: 'asc' }, { createdAt: 'asc' }],
			});
		},
		/** Candidates for duplicate detection: within a bounding box, in any city. */
		nearby(center: { lat: number; lng: number }, radiusKm: number) {
			const box = boundingBox(center, radiusKm);
			return db.place.findMany({
				where: {
					mergedIntoId: null,
					lat: { gte: box.south, lte: box.north },
					lng: { gte: box.west, lte: box.east },
				},
				select: {
					id: true,
					name: true,
					slug: true,
					lat: true,
					lng: true,
					status: true,
					community: { select: { slug: true } },
				},
			});
		},
	};
}
