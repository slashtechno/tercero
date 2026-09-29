import { Hono } from 'hono';
import { communitiesStaff } from '../features/communities/staff.routes.ts';
import { imagesStaff } from '../features/images/staff.routes.ts';
import { placesStaff } from '../features/places/staff.routes.ts';
import { suggestionsStaff } from '../features/suggestions/staff.routes.ts';
import type { AuthedEnv } from '../http/context.ts';
import { requireAuth } from '../middleware/authz.ts';

/**
 * Tier: community moderators/admins. Every route lives under /communities/:communityId so that
 * `requireCan(action)` can read the scope from the URL. The tier test enforces this.
 */
export const staffTier = new Hono<AuthedEnv>()
	.use(requireAuth)
	.route('/communities/:communityId', communitiesStaff)
	.route('/communities/:communityId/places', placesStaff)
	.route('/communities/:communityId/suggestions', suggestionsStaff)
	.route('/communities/:communityId/images', imagesStaff);
