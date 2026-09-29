import { z } from 'zod';

export const idSchema = z.string().uuid();
export const slugSchema = z
	.string()
	.min(2)
	.max(64)
	.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'lowercase letters, numbers and dashes');

export const paginationSchema = z.object({
	cursor: z.string().optional(),
	limit: z.coerce.number().int().min(1).max(100).default(30),
});
export type Pagination = z.infer<typeof paginationSchema>;

export type Page<T> = { items: T[]; nextCursor: string | null };

export const latLngSchema = z.object({
	lat: z.coerce.number().min(-90).max(90),
	lng: z.coerce.number().min(-180).max(180),
});
export type LatLng = z.infer<typeof latLngSchema>;

/** Wire format for every API error. */
export type ApiError = { error: { code: string; message: string; details?: unknown } };
