import * as pub from '$env/static/public';

/**
 * An optional PUBLIC_* variable. It is read through a namespace import, so a missing one is `undefined`
 * (and empty counts as missing) instead of a build error.
 */
export const optionalPublic = (key: string): string | undefined =>
	(pub as Record<string, string | undefined>)[key] || undefined;
