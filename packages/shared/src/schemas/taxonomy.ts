import { z } from 'zod';
import { iconNames } from '../registries/icons.ts';
import { slugSchema } from './common.ts';

export const categoryInputSchema = z.object({
	slug: slugSchema,
	name: z.string().trim().min(1).max(60),
	icon: z.enum(iconNames as [string, ...string[]]).default('pin'),
	sortOrder: z.number().int().default(0),
});

export const tagInputSchema = z.object({
	slug: slugSchema,
	name: z.string().trim().min(1).max(60),
});
