import { Hono } from 'hono';
import { cityRequestsMember } from '../features/communities/member.routes.ts';
import { contributionsMember } from '../features/contributions/member.routes.ts';
import { favoritesMember } from '../features/favorites/member.routes.ts';
import { imagesMember } from '../features/images/member.routes.ts';
import { notificationsMember } from '../features/notifications/member.routes.ts';
import { placesMember } from '../features/places/member.routes.ts';
import { suggestionsMember } from '../features/suggestions/member.routes.ts';
import { usersMember } from '../features/users/member.routes.ts';
import type { AuthedEnv } from '../http/context.ts';
import { requireAuth } from '../middleware/authz.ts';

/** Tier: any signed-in user. Handlers only touch what belongs to the caller. */
export const memberTier = new Hono<AuthedEnv>()
	.use(requireAuth)
	.route('/', usersMember)
	.route('/contributions', contributionsMember)
	.route('/suggestions', suggestionsMember)
	.route('/favorites', favoritesMember)
	.route('/city-requests', cityRequestsMember)
	.route('/images', imagesMember)
	.route('/places', placesMember)
	.route('/notifications', notificationsMember);
