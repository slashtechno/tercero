import { Hono } from 'hono';
import { communitiesPublic } from '../features/communities/public.routes.ts';
import { filesPublic } from '../features/files/public.routes.ts';
import { pinsPublic, placesPublic, similarPlacesPublic } from '../features/places/public.routes.ts';
import { taxonomyPublic } from '../features/taxonomy/public.routes.ts';
import type { AppEnv } from '../http/context.ts';

/** Tier: anyone. `principal` may still be present (used to personalize, never to gate). */
export const publicTier = new Hono<AppEnv>()
	.get('/health', (c) => c.json({ ok: true }))
	.route('/communities', communitiesPublic)
	.route('/communities/:communitySlug/places', placesPublic)
	.route('/communities/:communitySlug/pins', pinsPublic)
	.route('/communities/:communitySlug/similar-places', similarPlacesPublic)
	.route('/', taxonomyPublic)
	.route('/files', filesPublic);
