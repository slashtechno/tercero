import { z } from 'zod';
import { idSchema } from './common.ts';

/** Omit `ids` to mark everything read. */
export const notificationReadSchema = z.object({ ids: z.array(idSchema).max(100).optional() });
