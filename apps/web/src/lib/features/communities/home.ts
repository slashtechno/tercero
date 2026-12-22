import { brand } from '@tercero/shared/brand';
import Cookies from 'js-cookie';

/**
 * The last city this browser opened. `/`, the logo and the Places tab all lead there. A cookie, not localStorage, so the
 * server can redirect `/` before it sends any HTML (hooks.server.ts). It holds a city's slug and nothing personal, so it
 * stays through sign-out.
 */
export const HOME_COOKIE = `${brand.slug}-home`;

/** Where a remembered slug leads: its city, or the city list when there is none (or it looks wrong). */
export const homePath = (slug: string | null | undefined) =>
	slug && /^[a-z0-9-]+$/.test(slug) ? `/c/${slug}` : '/explore';

export const home = {
	get: () => (typeof document === 'undefined' ? null : (Cookies.get(HOME_COOKIE) ?? null)),
	set: (slug: string) => Cookies.set(HOME_COOKIE, slug, { expires: 365, sameSite: 'lax' }),
	clear: () => Cookies.remove(HOME_COOKIE),
};
