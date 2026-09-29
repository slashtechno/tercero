import type { z } from 'zod';

export type FieldErrors = Record<string, string>;

/** Client-side validation with the same zod schemas the API uses. */
export function validateForm<T>(
	schema: z.ZodType<T>,
	values: unknown,
): { data: T; errors: null } | { data: null; errors: FieldErrors } {
	const result = schema.safeParse(values);
	if (result.success) return { data: result.data, errors: null };
	const errors: FieldErrors = {};
	for (const issue of result.error.issues) {
		const key = issue.path.join('.') || '_';
		if (!errors[key]) errors[key] = issue.message;
	}
	return { data: null, errors };
}

/** Maps an API validation error (details = zod issues) into the same shape. */
export function errorsFromApi(details: unknown): FieldErrors {
	const errors: FieldErrors = {};
	if (!Array.isArray(details)) return errors;
	for (const issue of details as { path?: (string | number)[]; message?: string }[]) {
		const key = issue.path?.join('.') || '_';
		if (issue.message && !errors[key]) errors[key] = issue.message;
	}
	return errors;
}
