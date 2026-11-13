import type { ConfigKey } from './spec.ts';

/**
 * Values the hosting platform already knows, so a deploy does not need them typed in. Only Vercel today. An
 * explicit variable always wins. Needs "Automatically expose System Environment Variables" (on by default).
 *   PUBLIC_API_BASE_URL  `/api`, because the root vercel.json serves the API under /api on the same origin
 *   PUBLIC_WEB_ORIGIN    the production domain (VERCEL_PROJECT_PRODUCTION_URL), or this deployment's URL on previews
 *   API_CORS_ORIGINS     the same origin, because the site and the API share it
 */
export function platformDefaults(
	env: NodeJS.ProcessEnv = process.env,
): Partial<Record<ConfigKey, string>> {
	if (!env.VERCEL) return {};
	const host =
		env.VERCEL_ENV === 'production' && env.VERCEL_PROJECT_PRODUCTION_URL
			? env.VERCEL_PROJECT_PRODUCTION_URL
			: env.VERCEL_URL;
	const origin = host ? `https://${host}` : undefined;
	return {
		PUBLIC_API_BASE_URL: '/api',
		...(origin && { PUBLIC_WEB_ORIGIN: origin, API_CORS_ORIGINS: origin }),
	};
}
