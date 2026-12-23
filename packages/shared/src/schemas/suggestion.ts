import { z } from 'zod';
import { idSchema, paginationSchema } from './common.ts';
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

/** Max suggestions per bulk review request. */
export const BULK_REVIEW_LIMIT = 50;

/** One decision for many suggestions. */
export const suggestionDecisionSchema = z.object({
	decision: z.enum(['APPROVED', 'REJECTED']),
	note: z.string().trim().max(500).default(''),
});

/**
 * One suggestion's review. `payload` is the moderator's corrected version, applied instead of the member's; core checks
 * it against the suggestion's type.
 */
export const suggestionReviewSchema = suggestionDecisionSchema.extend({
	payload: z.record(z.string(), z.unknown()).optional(),
});

export const suggestionQueueQuerySchema = paginationSchema.extend({
	communityId: idSchema.optional(),
	placeId: idSchema.optional(),
	submittedById: idSchema.optional(),
	reviewedById: idSchema.optional(),
	status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN', 'ALL']).default('PENDING'),
});
