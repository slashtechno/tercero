import { brand } from '@tercero/shared/brand';
import Cookies from 'js-cookie';

/**
 * The last city this browser looked at. Having one means the visitor is not new, so `/` opens that city instead of the
 * landing page. A cookie, not localStorage, so the server can redirect before it sends any HTML (hooks.server.ts). It
 * holds a city's slug and nothing personal, so it stays through sign-out.
 */
export const HOME_COOKIE = `${brand.slug}-home`;

export const home = {
	get: () => (typeof document === 'undefined' ? null : (Cookies.get(HOME_COOKIE) ?? null)),
	set: (slug: string) => Cookies.set(HOME_COOKIE, slug, { expires: 365, sameSite: 'lax' }),
	clear: () => Cookies.remove(HOME_COOKIE),
};
