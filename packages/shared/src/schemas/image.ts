import { z } from 'zod';
import { idSchema } from './common.ts';

export const imageStatuses = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export type ImageStatus = (typeof imageStatuses)[number];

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
