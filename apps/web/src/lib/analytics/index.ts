/**
 * Counts page views. To switch services, write a file like providers/vercel.ts and add it to `providers`.
 * PUBLIC_ANALYTICS_PROVIDER names the one in use. Unset, or a name that is not here, counts nothing.
 */
import { optionalPublic } from '$lib/optional-public.ts';
import { vercelAnalytics } from './providers/vercel.ts';

/**
 * `path` has no query: on a city page the query holds what someone searched for and where they moved the map.
 * `route` is the pattern, such as `/c/[community]/p/[place]`.
 */
export type PageView = { path: string; route: string };
export type TrackView = (view: PageView) => void;

const providers: Record<string, () => TrackView> = { vercel: vercelAnalytics };
const send = providers[optionalPublic('PUBLIC_ANALYTICS_PROVIDER') ?? '']?.();

/** Staff pages are left out: they are work, not visits, and their addresses hold people's ids. */
export const trackView: TrackView = (view) => {
	if (!/^\/(staff|admin)(\/|$)/.test(view.path)) send?.(view);
};
