import {
	boundingBox,
	type PlaceDetails,
	type PlaceListQuery,
	type PlaceStatus,
	type PlaceTextField,
} from '@tercero/shared';
import type { Db } from '../client.ts';
import type { Prisma } from '../generated/client.ts';
import { createdAtWindow, keyset, toDatePage, toPage } from './pagination.ts';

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
	category: { select: { slug: true, name: true, icon: true } },
	community: { select: { slug: true, name: true, timezone: true } },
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
	community: { select: { id: true, slug: true, name: true, timezone: true } },
	mergedInto: { select: { slug: true } },
	tags: { include: { tag: true } },
	images: { where: { status: 'APPROVED' as const }, orderBy: { sortOrder: 'asc' as const } },
} satisfies Prisma.PlaceInclude;

/** Column values for create/update; tags handled separately. */
export type PlaceRow = Pick<PlaceDetails, PlaceTextField> & {
	slug: string;
	categoryId: string;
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
type PlaceFilters = Pick<PlaceListQuery, 'category' | 'tag' | 'has'>;

/** `status` is PUBLISHED unless staff ask for another one. */
export type ListOptions = { status?: PlaceStatus | 'ALL'; ids?: string[] };

/** Filters shared by every list mode. `ids` restricts to full-text matches when a search is active. */
/** `communityId` undefined lists every community. */
function listWhere(
	communityId: string | undefined,
	q: PlaceFilters,
	opts: ListOptions,
	extra: Prisma.PlaceWhereInput[] = [],
): Prisma.PlaceWhereInput {
	const { status = 'PUBLISHED' } = opts;
	return {
		...(communityId && { communityId }),
		...(status !== 'ALL' && { status }),
		...(opts.ids && { id: { in: opts.ids } }),
		...(q.category && { category: { slug: q.category } }),
		...(q.tag && { tags: { some: { tag: { slug: q.tag } } } }),
		AND: [...mustHave(q.has), ...extra],
	};
}

export function placesRepo(db: Db) {
	return {
		/** Name-ordered, cursor-paginated page. */
		async list(communityId: string | undefined, q: PlaceListQuery, opts: ListOptions = {}) {
			const after = keyset<Prisma.PlaceWhereInput>(q.cursor, { field: 'name', dir: 'asc' });
			const rows = await db.place.findMany({
				where: listWhere(communityId, q, opts, after),
				select: placeSummarySelect,
				orderBy: [{ name: 'asc' }, { id: 'asc' }],
				take: q.limit + 1,
			});
			return toPage(rows, q.limit, (p) => p.name);
		},
		/** Every place matching the filters, reduced to what ranking needs; the caller sorts and pages. */
		rankable(communityId: string | undefined, q: PlaceListQuery, opts: ListOptions = {}) {
			return db.place.findMany({
				where: listWhere(communityId, q, opts),
				select: {
					id: true,
					lat: true,
					lng: true,
					hours: true,
					community: { select: { timezone: true } },
				},
			});
		},
		/** What decides which filters are worth offering. */
		filterable(communityId: string) {
			return db.place.findMany({
				where: { communityId, status: 'PUBLISHED' },
				select: { attributes: true, hours: true },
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
					category: { select: { slug: true, icon: true } },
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
		slugExists(communityId: string, slug: string) {
			return db.place
				.findUnique({ where: { communityId_slug: { communityId, slug } }, select: { id: true } })
				.then(Boolean);
		},
		// Nested writes run in a transaction on one connection, where Prisma would load an `include` with parallel
		// queries (pg deprecation warning). So write, then re-read. Inside a caller's own
		// transaction (approving a suggestion) the re-read shares its connection, and the warning is harmless.
		async create(communityId: string, row: PlaceRow, tagIds: string[], createdById: string | null) {
			const { id } = await db.place.create({
				data: {
					communityId,
					createdById,
					...row,
					tags: { create: tagIds.map((tagId) => ({ tagId })) },
				},
				select: { id: true },
			});
			return db.place.findUniqueOrThrow({ where: { id }, include: placeDetailInclude });
		},
		async update(id: string, row: Partial<PlaceRow> & { verifiedAt?: Date }, tagIds?: string[]) {
			await db.place.update({
				where: { id },
				data: {
					...row,
					...(tagIds && { tags: { deleteMany: {}, create: tagIds.map((tagId) => ({ tagId })) } }),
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
		 * Moves everything attached to `sourceId` onto `targetId` in one transaction, then archives the source
		 * with a pointer to the target (old links redirect). Tags and favorites are unioned.
		 */
		mergeInto(sourceId: string, targetId: string) {
			return db.$transaction(async (tx) => {
				const favs = await tx.favorite.findMany({ where: { placeId: sourceId } });
				await tx.favorite.createMany({
					data: favs.map((f) => ({ userId: f.userId, placeId: targetId, createdAt: f.createdAt })),
					skipDuplicates: true,
				});
				await tx.favorite.deleteMany({ where: { placeId: sourceId } });
				const tags = await tx.placeTag.findMany({ where: { placeId: sourceId } });
				await tx.placeTag.createMany({
					data: tags.map((t) => ({ placeId: targetId, tagId: t.tagId })),
					skipDuplicates: true,
				});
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
					data: { status: 'ARCHIVED', mergedIntoId: targetId },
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
				include: { category: { select: { slug: true } }, tags: { include: { tag: true } } },
				orderBy: [{ name: 'asc' }, { id: 'asc' }],
			});
		},
		/** Hard delete. The caller reads the photo keys first and deletes the files after (`deletePlace` in core). */
		delete(id: string) {
			return db.place.delete({ where: { id } });
		},
		/** Candidates for duplicate detection: same community, within a bounding box. */
		nearby(communityId: string, center: { lat: number; lng: number }, radiusKm: number) {
			const box = boundingBox(center, radiusKm);
			return db.place.findMany({
				where: {
					communityId,
					status: { not: 'ARCHIVED' },
					lat: { gte: box.south, lte: box.north },
					lng: { gte: box.west, lte: box.east },
				},
				select: { id: true, name: true, slug: true, lat: true, lng: true, status: true },
			});
		},
	};
}
