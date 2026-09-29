import { z } from 'zod';
import { isValidTimeZone } from '../time/hours.ts';
import { latLngSchema, slugSchema } from './common.ts';

export const communityInputSchema = z.object({
	slug: slugSchema,
	name: z.string().trim().min(2).max(80),
	description: z.string().trim().max(1000).default(''),
	center: latLngSchema,
	radiusKm: z.number().min(1).max(500).default(25),
	timezone: z.string().refine(isValidTimeZone, 'Unknown timezone').default('UTC'),
});
export type CommunityInput = z.infer<typeof communityInputSchema>;
