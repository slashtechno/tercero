import { Hono } from 'hono';
import { favoritesMember } from '../features/favorites/member.routes.ts';
import { imagesMember } from '../features/images/member.routes.ts';
import { suggestionsMember } from '../features/suggestions/member.routes.ts';
import { usersMember } from '../features/users/member.routes.ts';
import type { AuthedEnv } from '../http/context.ts';
import { requireAuth } from '../middleware/authz.ts';

/** Tier: any signed-in user. Ownership rules are checked inside handlers via assertCan. */
export const memberTier = new Hono<AuthedEnv>()
	.use(requireAuth)
	.route('/', usersMember)
	.route('/suggestions', suggestionsMember)
	.route('/favorites', favoritesMember)
	.route('/images', imagesMember);
