import type { Ctx } from '../context.ts';
import { DomainError } from '../errors.ts';

function assertUnused(used: number, what: string) {
	if (used > 0) throw new DomainError('CONFLICT', `${what} is used by ${used} places`);
}

/** Refuses while any place uses the category (409). Nothing cascades. */
export async function deleteCategory(ctx: Ctx, id: string) {
	const t = ctx.repos.taxonomy;
	assertUnused(await t.countCategoryUse(id), 'Category');
	await t.deleteCategory(id);
}

/** Refuses while any place uses the tag (409). Nothing cascades. */
export async function deleteTag(ctx: Ctx, id: string) {
	const t = ctx.repos.taxonomy;
	assertUnused(await t.countTagUse(id), 'Tag');
	await t.deleteTag(id);
}
