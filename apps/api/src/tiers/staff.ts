import { Hono } from 'hono';
import { imagesStaff } from '../features/images/staff.routes.ts';
import { placesStaff } from '../features/places/staff.routes.ts';
import { suggestionsStaff } from '../features/suggestions/staff.routes.ts';
import type { AuthedEnv } from '../http/context.ts';
import { requireAuth, requireRole } from '../middleware/authz.ts';

/** Tier: moderators (and admins), across every community. Content work only; nothing irreversible. */
export const staffTier = new Hono<AuthedEnv>()
	.use(requireAuth)
	.use(requireRole('MODERATOR'))
	.route('/places', placesStaff)
	.route('/suggestions', suggestionsStaff)
	.route('/images', imagesStaff);
