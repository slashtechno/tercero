import { z } from 'zod';
import { roles } from '../registries/roles.ts';

export const profilePatchSchema = z.object({
	/** Private (only you and admins see these). */
	firstName: z.string().trim().max(60).optional(),
	lastName: z.string().trim().max(60).optional(),
	/** PUBLIC: shown on leaderboards and in community activity. */
	displayName: z.string().trim().min(1).max(40).optional(),
	/** false = leave me off leaderboards and activity credits. */
	publicCredit: z.boolean().optional(),
	emailNotifications: z.boolean().optional(),
});
export type ProfilePatch = z.infer<typeof profilePatchSchema>;

export const rolePatchSchema = z.object({ role: z.enum(roles) });
