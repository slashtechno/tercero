import { brand } from '@tercero/shared/brand';

/**
 * Says that someone is signed in on this browser, so the server can open the app instead of the landing page at `/`
 * (hooks.server.ts). It proves nothing and gives no access: the API checks the real session.
 */
export const MEMBER_COOKIE = `${brand.slug}-member`;

const YEAR_S = 365 * 24 * 60 * 60;

export function setMemberCookie(signedIn: boolean) {
	// biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing in browsers people still use
	document.cookie = `${MEMBER_COOKIE}=1; path=/; samesite=lax; max-age=${signedIn ? YEAR_S : 0}`;
}
