import type { Context } from 'hono';

/**
 * Reads a path param declared by a PARENT router (e.g. `:communitySlug` from the public places router).
 * Hono cannot type those in sub-apps, so this asserts instead of returning `string | undefined`.
 */
export function param(c: Context, name: 'communitySlug'): string {
	const v = c.req.param(name);
	if (!v) throw new Error(`Route mounted without :${name} in its path`);
	return v;
}
