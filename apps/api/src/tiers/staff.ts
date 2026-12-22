import { Hono } from 'hono';
import { imagesStaff } from '../features/images/staff.routes.ts';
import { pointToSignIn } from '../features/mcp/sign-in.ts';
import { mcpStaff } from '../features/mcp/staff.routes.ts';
import { placesStaff } from '../features/places/staff.routes.ts';
import { suggestionsStaff } from '../features/suggestions/staff.routes.ts';
import type { AuthedEnv } from '../http/context.ts';
import { requireAuth, requireRole } from '../middleware/authz.ts';

/** Tier: moderators (and admins), across every community. Content work only; nothing irreversible. */
export const staffTier = new Hono<AuthedEnv>()
	.use('/mcp', pointToSignIn)
	.use(requireAuth)
	.use(requireRole('MODERATOR'))
	/** How much waits for review. The app shows it on the Staff tab. */
	.get('/waiting', async (c) => {
		const { suggestions, images } = c.get('ctx').repos;
		const [sent, photos] = await Promise.all([suggestions.countWaiting(), images.countWaiting()]);
		return c.json({ suggestions: sent, photos });
	})
	.route('/places', placesStaff)
	.route('/suggestions', suggestionsStaff)
	.route('/images', imagesStaff)
	.route('/mcp', mcpStaff);
