import { z } from 'zod';
import { isValidTimeZone } from '../time/hours.ts';
import { latLngSchema } from './common.ts';

/** Field rules without defaults: shared by the create and the patch schema. */
const communityFields = {
	name: z.string().trim().min(2).max(80),
	description: z.string().trim().max(1000),
	center: latLngSchema,
	radiusKm: z.number().min(1).max(500),
	timezone: z.string().refine(isValidTimeZone, 'Unknown timezone'),
};

export const communityInputSchema = z.object({
	...communityFields,
	description: communityFields.description.default(''),
	radiusKm: communityFields.radiusKm.default(25),
	timezone: communityFields.timezone.default('UTC'),
});
export type CommunityInput = z.infer<typeof communityInputSchema>;

/** Partial update: only the fields sent. `communityInputSchema.partial()` would refill the defaults. */
export const communityPatchSchema = z.object(communityFields).partial();
export type CommunityPatch = z.infer<typeof communityPatchSchema>;

/** A city that someone asks for, as the address search names it: "Madison, Dane County, Wisconsin, United States". */
export const cityRequestSchema = latLngSchema.extend({ name: z.string().trim().min(2).max(300) });
export type CityRequestInput = z.infer<typeof cityRequestSchema>;

/** "Madison" from the full name of a city. */
export const shortCityName = (name: string) => name.split(',')[0]?.trim() || name;
