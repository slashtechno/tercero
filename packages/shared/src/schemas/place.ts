import { z } from 'zod';
import { amenitiesSchema } from '../registries/amenities.ts';
import { weeklyHoursSchema } from '../time/hours.ts';
import { idSchema, latLngSchema, paginationSchema, slugSchema } from './common.ts';

export const placeStatuses = ['PUBLISHED', 'ARCHIVED', 'CLOSED'] as const;
export type PlaceStatus = (typeof placeStatuses)[number];

/** Field rules without defaults: shared by the full and the partial schema. */
const placeFields = {
	name: z.string().trim().min(2).max(120),
	categorySlug: slugSchema,
	description: z.string().trim().max(2000),
	address: z.string().trim().max(240),
	location: latLngSchema,
	website: z.string().trim().url().max(300).or(z.literal('')),
	phone: z.string().trim().max(40),
	attributes: amenitiesSchema,
	/** null = unknown. */
	hours: weeklyHoursSchema.nullable(),
	tagSlugs: z.array(slugSchema).max(20),
};

/** Fields a human fills in. Used for NEW_PLACE suggestions; optional fields default to empty. */
export const placeDetailsSchema = z.object({
	...placeFields,
	description: placeFields.description.default(''),
	address: placeFields.address.default(''),
	website: placeFields.website.default(''),
	phone: placeFields.phone.default(''),
	attributes: placeFields.attributes.default({}),
	hours: placeFields.hours.default(null),
	tagSlugs: placeFields.tagSlugs.default([]),
});
export type PlaceDetails = z.infer<typeof placeDetailsSchema>;

/**
 * Partial update (UPDATE_PLACE suggestions, staff PATCH). Built from the default-free rules on purpose:
 * `placeDetailsSchema.partial()` would fill every omitted field with its default and blank real data.
 */
export const placePatchSchema = z.object(placeFields).partial();
export type PlacePatch = z.infer<typeof placePatchSchema>;

export const placeSorts = ['name', 'distance', 'relevance'] as const;

/**
 * `sort=name` (default) pages with a cursor. `relevance` (needs `q`) and `distance` (needs `near`) return the
 * best `limit` matches in one page, without a cursor: ranking is computed, not a column to page on.
 */
export const placeListQuerySchema = paginationSchema.extend({
	q: z.string().trim().max(80).optional(),
	category: slugSchema.optional(),
	tag: slugSchema.optional(),
	/** amenity filters: `wifi=true`, `cost=free` — validated against the registry at runtime */
	amenity: z.array(z.string()).or(z.string()).optional(),
	near: z
		.string()
		.regex(/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/)
		.optional(),
	sort: z.enum(placeSorts).optional(),
	/** `true` keeps only places whose known hours say they are open now (unknown hours are excluded). */
	openNow: z.enum(['true']).optional(),
});
export type PlaceListQuery = z.infer<typeof placeListQuerySchema>;

export const placeIdParam = z.object({ placeId: idSchema });
