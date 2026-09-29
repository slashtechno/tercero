import { z } from 'zod';
import { communityRoles } from '../registries/roles.ts';
import { idSchema, latLngSchema, slugSchema } from './common.ts';

export const communityInputSchema = z.object({
	slug: slugSchema,
	name: z.string().trim().min(2).max(80),
	description: z.string().trim().max(1000).default(''),
	center: latLngSchema,
	radiusKm: z.number().min(1).max(500).default(25),
});
export type CommunityInput = z.infer<typeof communityInputSchema>;

export const membershipInputSchema = z.object({
	userId: idSchema,
	role: z.enum(communityRoles),
});
export type MembershipInput = z.infer<typeof membershipInputSchema>;
