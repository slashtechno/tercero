import { Hono } from 'hono';
import { communitiesPublic } from '../features/communities/public.routes.ts';
import { filesPublic } from '../features/files/public.routes.ts';
import { mcpSignIn } from '../features/mcp/sign-in.ts';
import {
	placePublic,
	placesPublic,
	similarPlacesPublic,
} from '../features/places/public.routes.ts';
import { taxonomyPublic } from '../features/taxonomy/public.routes.ts';
import { accountNotices } from '../features/users/public.routes.ts';
import type { AppEnv } from '../http/context.ts';

/** Tier: anyone. `principal` may still be present (used to personalize, never to gate). */
export const publicTier = new Hono<AppEnv>()
	.get('/health', (c) => c.json({ ok: true }))
	.route('/communities', communitiesPublic)
	.route('/places', placesPublic)
	.route('/communities/:communitySlug/places', placePublic)
	.route('/communities/:communitySlug/similar-places', similarPlacesPublic)
	.route('/', taxonomyPublic)
	.route('/files', filesPublic)
	.route('/mcp-sign-in', mcpSignIn)
	.route('/account-notices', accountNotices);
