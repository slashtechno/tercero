import { zValidator } from '@hono/zod-validator';
import type { ApiError } from '@tercero/shared';
import type { ValidationTargets } from 'hono';
import type { z } from 'zod';

/**
 * zValidator with the project-wide error envelope. Use this, never zValidator directly.
 * The 400 literal matters: it lets the RPC client's `unwrap()` separate error from success types.
 */
export function validate<T extends z.ZodType, Target extends keyof ValidationTargets>(
	target: Target,
	schema: T,
) {
	return zValidator(target, schema, (result, c) => {
		if (!result.success) {
			const body: ApiError = {
				error: { code: 'VALIDATION', message: 'Invalid request', details: result.error.issues },
			};
			return c.json(body, 400);
		}
	});
}
