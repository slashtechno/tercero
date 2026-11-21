import { brand } from '@tercero/shared/brand';
import Cookies from 'js-cookie';

/**
 * Where `/` sends this browser: the last community a signed-in person opened. A cookie, not localStorage, so the server
 * can redirect before it sends any HTML (hooks.server.ts). It exists only while signed in; signed-out visitors always get
 * the landing page.
 *
 * The server cannot tell whether the person is still signed in. If the sign-in ended while the app was closed, the
 * cookie is stale and `/` redirects wrongly. So that redirect also sets a short-lived marker (BOUNCE_COOKIE): the root
 * layout, once it knows the person is signed out, clears the cookie and sends them back to `/` (`undoStaleBounce`).
 */
export const HOME_COOKIE = `${brand.slug}-home`;
export const BOUNCE_COOKIE = `${brand.slug}-bounce`;
/** Long enough for the redirected page to load and the sign-in state to settle. */
export const BOUNCE_SECONDS = 30;

/** Where a remembered slug leads: its community, or the community list when there is none (or it looks wrong). */
export const homePath = (slug: string | null | undefined) =>
	slug && /^[a-z0-9-]+$/.test(slug) ? `/c/${slug}` : '/explore';

export const home = {
	get: () => (typeof document === 'undefined' ? null : (Cookies.get(HOME_COOKIE) ?? null)),
	set: (slug: string) => Cookies.set(HOME_COOKIE, slug, { expires: 365, sameSite: 'lax' }),
	clear: () => Cookies.remove(HOME_COOKIE),
	clearBounce: () => Cookies.remove(BOUNCE_COOKIE),
	/**
	 * Call once the person is known to be signed out. Returns true when this page was reached by a `/` redirect that
	 * a stale cookie caused; the cookie is then cleared and the caller sends the person back to `/`.
	 */
	undoStaleBounce() {
		const bounced = Cookies.get(BOUNCE_COOKIE) !== undefined;
		this.clearBounce();
		this.clear();
		return bounced;
	},
};
