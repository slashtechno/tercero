import { z } from 'zod';
import { idSchema } from './common.ts';

/** There is no "rejected": rejecting a photo deletes it. */
export type ImageStatus = 'PENDING' | 'APPROVED';

/** Enforced on both client (pre-upload) and server. */
export const imageLimits = {
	maxBytes: 3 * 1024 * 1024,
	maxEdgePx: 2048,
	acceptedTypes: ['image/jpeg', 'image/png', 'image/webp'] as const,
	maxPerPlace: 20,
};

export const imageReorderSchema = z.object({
	placeId: idSchema,
	orderedIds: z.array(idSchema).max(50),
});

export const imageModerationSchema = z.object({
	status: z.enum(['APPROVED', 'REJECTED']),
});
