import { z } from 'zod';
import { idSchema } from './common.ts';
import { placeDetailsSchema, placePatchSchema } from './place.ts';

/** Discriminated union: payload shape is fixed by `type`. Add a variant per suggestion type. */
export const suggestionInputSchema = z.discriminatedUnion('type', [
	z.object({
		type: z.literal('NEW_PLACE'),
		communityId: idSchema,
		payload: placeDetailsSchema,
		note: z.string().trim().max(500).default(''),
	}),
	z.object({
		type: z.literal('UPDATE_PLACE'),
		placeId: idSchema,
		payload: placePatchSchema,
		note: z.string().trim().max(500).default(''),
	}),
	z.object({
		type: z.literal('REPORT_CLOSED'),
		placeId: idSchema,
		payload: z.object({ reason: z.string().trim().min(3).max(500) }),
		note: z.string().trim().max(500).default(''),
	}),
]);
export type SuggestionInput = z.infer<typeof suggestionInputSchema>;

export const suggestionReviewSchema = z.object({
	decision: z.enum(['APPROVED', 'REJECTED']),
	note: z.string().trim().max(500).default(''),
});
export type SuggestionReview = z.infer<typeof suggestionReviewSchema>;

export const suggestionQueueQuerySchema = z.object({
	communityId: idSchema.optional(),
	status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN']).default('PENDING'),
	cursor: z.string().optional(),
	limit: z.coerce.number().int().min(1).max(100).default(30),
});
