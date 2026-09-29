import { PUBLIC_BUILD_TARGET } from '$env/static/public';

/**
 * Public pages are server-rendered on web (SEO). The Capacitor build has no server, so it is a pure SPA.
 * Authenticated areas opt out of SSR in their own +layout.ts.
 */
export const ssr = PUBLIC_BUILD_TARGET !== 'capacitor';
export const prerender = false;
export const trailingSlash = 'never';
