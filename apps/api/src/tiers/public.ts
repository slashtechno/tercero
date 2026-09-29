import { Hono } from 'hono';
import { communitiesPublic } from '../features/communities/public.routes.ts';
import { filesPublic } from '../features/files/public.routes.ts';
import { placesPublic } from '../features/places/public.routes.ts';
import { taxonomyPublic } from '../features/taxonomy/public.routes.ts';
import { webhooksPublic } from '../features/webhooks/public.routes.ts';
import type { AppEnv } from '../http/context.ts';

/** Tier: anyone. `principal` may still be present (used to personalize, never to gate). */
export const publicTier = new Hono<AppEnv>()
	.get('/health', (c) => c.json({ ok: true }))
	.route('/communities', communitiesPublic)
	.route('/communities/:communitySlug/places', placesPublic)
	.route('/', taxonomyPublic)
	.route('/files', filesPublic)
	.route('/webhooks', webhooksPublic);
