import { Hono } from 'hono';
import { communitiesAdmin } from '../features/communities/admin.routes.ts';
import { maintenanceAdmin } from '../features/maintenance/admin.routes.ts';
import { placesAdmin } from '../features/places/admin.routes.ts';
import { taxonomyAdmin } from '../features/taxonomy/admin.routes.ts';
import { usersAdmin } from '../features/users/admin.routes.ts';
import type { AuthedEnv } from '../http/context.ts';
import { requireAuth, requireRole } from '../middleware/authz.ts';

/** Tier: admins. Structure (communities, taxonomy), people (roles) and irreversible operations. */
export const adminTier = new Hono<AuthedEnv>()
	.use(requireAuth)
	.use(requireRole('ADMIN'))
	.route('/communities', communitiesAdmin)
	.route('/taxonomy', taxonomyAdmin)
	.route('/users', usersAdmin)
	.route('/maintenance', maintenanceAdmin)
	.route('/places', placesAdmin);
