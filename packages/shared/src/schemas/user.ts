import { z } from 'zod';
import { roles } from '../registries/roles.ts';
import { isStaffName } from '../text/public-name.ts';

export const profilePatchSchema = z.object({
	/** Private (only you and admins see these). */
	firstName: z.string().trim().max(60).optional(),
	lastName: z.string().trim().max(60).optional(),
	/** PUBLIC: shown in community activity. */
	displayName: z
		.string()
		.trim()
		.min(1)
		.max(40)
		.refine((name) => !isStaffName(name), 'This reads as a staff role. Use a personal name.')
		.optional(),
	/** false = leave me off activity credits. */
	publicCredit: z.boolean().optional(),
	emailNotifications: z.boolean().optional(),
});

/** What an admin may change on someone else's profile: the public name, when it is offensive or misleading. */
export const adminUserPatchSchema = z.object({
	displayName: profilePatchSchema.shape.displayName.unwrap(),
});

export const rolePatchSchema = z.object({ role: z.enum(roles) });
