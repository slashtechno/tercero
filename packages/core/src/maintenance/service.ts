import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';

/**
 * Maintenance checks for drift the app cannot prevent: things changed in someone else's dashboard (the sign-in
 * provider, the storage bucket). Each check is read-only and pages with a cursor, one outside request per page, so
 * the admin UI walks the pages; deleting what a check finds is a separate, single-record action.
 */

/** Live accounts the sign-in provider no longer has (deleted in its own dashboard, which never tells us). */
export async function findOrphanedAccounts(ctx: Ctx, q: { cursor?: string; limit: number }) {
	const page = await ctx.repos.users.listLive(ctx.auth.name, q);
	const existing = await ctx.auth.existingSubjects(page.items.map((u) => u.authSubject));
	const orphans = page.items
		.filter((u) => !existing.has(u.authSubject))
		.map(({ authSubject: _subject, ...u }) => u);
	return { items: orphans, nextCursor: page.nextCursor, checked: page.items.length };
}

function assertStorageOn(ctx: Ctx) {
	if (ctx.storage.name === 'none')
		throw new DomainError(
			'UNAVAILABLE',
			'Photo storage is turned off, so there is nothing to check.',
		);
}

/** Photo records whose file is gone from storage (deleted in the bucket console or off the disk): broken images. */
export async function findPhotosMissingFiles(ctx: Ctx, q: { cursor?: string; limit: number }) {
	assertStorageOn(ctx);
	const page = await ctx.repos.images.listForFileCheck(q);
	const present = await Promise.all(page.items.map((i) => ctx.storage.exists(i.storageKey)));
	const missing = page.items.filter((_, i) => !present[i]).map(({ storageKey: _key, ...i }) => i);
	return { items: missing, nextCursor: page.nextCursor, checked: page.items.length };
}

/** Prefix of everything the app stores; maintenance never lists or deletes outside it (the bucket may be shared). */
const STORAGE_PREFIX = 'places/';

/**
 * Stored files with no photo record: uploaded or left behind from outside the app. Uploads write the record first,
 * so a file the app is still writing always has one and is never listed here. `cursor` belongs to the storage provider.
 */
export async function findOrphanedFiles(ctx: Ctx, q: { cursor?: string; limit: number }) {
	assertStorageOn(ctx);
	const page = await ctx.storage.list({ prefix: STORAGE_PREFIX, cursor: q.cursor, limit: q.limit });
	const inUse = await ctx.repos.images.keysInUse(page.items.map((f) => f.key));
	const orphans = page.items
		.filter((f) => !inUse.has(f.key))
		.map((f) => ({ id: f.key, bytes: f.bytes }));
	return { items: orphans, nextCursor: page.nextCursor, checked: page.items.length };
}

/** Deletes one stored file, after checking again that nothing points at it. */
export async function deleteOrphanedFile(ctx: Ctx, key: string) {
	if (!key.startsWith(STORAGE_PREFIX)) throw new DomainError('INVALID', 'Not a file of this app');
	if ((await ctx.repos.images.keysInUse([key])).size > 0)
		throw new DomainError('CONFLICT', 'A photo still uses this file');
	await ctx.storage.delete(key);
}
