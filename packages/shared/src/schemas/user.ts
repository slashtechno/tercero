import { z } from 'zod';
import { globalRoles } from '../registries/roles.ts';

export const profilePatchSchema = z.object({
	displayName: z.string().trim().min(1).max(60).optional(),
});
export type ProfilePatch = z.infer<typeof profilePatchSchema>;

export const globalRolePatchSchema = z.object({ globalRole: z.enum(globalRoles) });
