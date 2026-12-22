import { home, homePath } from '$features/communities/home.ts';
import { localPath } from '$lib/url/local-path.ts';
import type { GateReason } from './gate.svelte.ts';

/** Where to go after signing in: the `?next=` path when it is on this site, else the last city. */
export const safeNext = (url: URL): string =>
	localPath(url.searchParams.get('next'), url) ?? homePath(home.get());

/** Sign-in link that says why, and brings the person back to `url` afterwards. */
export function signInHref(url: URL, reason: GateReason): string {
	return `/sign-in?for=${reason}&next=${encodeURIComponent(url.pathname + url.search)}`;
}
