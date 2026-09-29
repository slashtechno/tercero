import { z } from 'zod';

export const imageStatuses = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export type ImageStatus = (typeof imageStatuses)[number];

/** Enforced on both client (pre-upload) and server. */
export const imageLimits = {
	maxBytes: 3 * 1024 * 1024,
	maxEdgePx: 2048,
	acceptedTypes: ['image/jpeg', 'image/png', 'image/webp'] as const,
	maxPerPlace: 20,
};

export const imageMetaSchema = z.object({
	alt: z.string().trim().max(200).default(''),
});
export type ImageMeta = z.infer<typeof imageMetaSchema>;

export const imageModerationSchema = z.object({
	status: z.enum(['APPROVED', 'REJECTED']),
});
