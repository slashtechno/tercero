import type { z } from 'zod';
import { ApiRequestError } from '$lib/api/client.ts';
import { Busy } from './busy.svelte.ts';
import { errorsFromApi, type FieldErrors, validateForm } from './validate.ts';

/**
 * Submit flow shared by the forms: validate with the shared zod schema, run `save`, and show server
 * validation errors (an `ApiRequestError`) next to the fields. Anything else is thrown to the global error toast.
 * `onerrors` runs after the errors show, for example to scroll to the first one.
 */
export function createForm<T>(opts: {
	schema: () => z.ZodType<T>;
	values: () => unknown;
	save: (data: T) => Promise<void> | void;
	onerrors?: () => Promise<void> | void;
}) {
	let errors = $state<FieldErrors>({});
	const busy = new Busy();

	async function fail(next: FieldErrors) {
		errors = next;
		await opts.onerrors?.();
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		const r = validateForm(opts.schema(), opts.values());
		if (r.errors) return fail(r.errors);
		errors = {};
		await busy.run(async () => {
			try {
				await opts.save(r.data);
			} catch (err) {
				if (!(err instanceof ApiRequestError)) throw err;
				// Only errors that name a field show in the form. The rest (a conflict, a rate limit) go to the error toast.
				const fields = errorsFromApi(err.details);
				if (Object.keys(fields).length === 0) throw err;
				await fail({ _: err.message, ...fields });
			}
		});
	}

	return {
		get errors() {
			return errors;
		},
		get busy() {
			return busy.now;
		},
		submit,
		fail,
	};
}
