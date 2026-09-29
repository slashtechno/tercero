import { z } from 'zod';
import { roles } from '../registries/roles.ts';

export const profilePatchSchema = z.object({
	displayName: z.string().trim().min(1).max(60).optional(),
	emailNotifications: z.boolean().optional(),
});
export type ProfilePatch = z.infer<typeof profilePatchSchema>;

export const rolePatchSchema = z.object({ role: z.enum(roles) });
