import type { Ctx } from '../context.ts';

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

/** Photo records whose file is gone from storage (deleted in the bucket console or off the disk): broken images. */
export async function findPhotosMissingFiles(ctx: Ctx, q: { cursor?: string; limit: number }) {
	const page = await ctx.repos.images.listForFileCheck(q);
	const present = await Promise.all(page.items.map((i) => ctx.storage.exists(i.storageKey)));
	const missing = page.items.filter((_, i) => !present[i]).map(({ storageKey: _key, ...i }) => i);
	return { items: missing, nextCursor: page.nextCursor, checked: page.items.length };
}
