import type { AppType } from '@tercero/api/types';
import type { ApiError } from '@tercero/shared';
import { type ClientResponse, hc } from 'hono/client';
import type { ResponseFormat } from 'hono/types';
import { PUBLIC_API_BASE_URL } from '$env/static/public';
import { authHeaders } from '$lib/auth/session.svelte.ts';
import { withOfflineCache } from './offline-cache.ts';

/**
 * Hono RPC client: `api.public.communities.$get()` is typed end-to-end from apps/api.
 * Pass SvelteKit's `fetch` from load functions so SSR requests are traced and relative.
 */
export function createApi(fetchImpl: typeof fetch = fetch) {
	return hc<AppType>(PUBLIC_API_BASE_URL, {
		fetch: withOfflineCache(fetchImpl),
		headers: authHeaders,
	});
}

export const api = createApi();
export type Api = ReturnType<typeof createApi>;

export class ApiRequestError extends Error {
	constructor(
		public readonly status: number,
		public readonly code: string,
		message: string,
		public readonly details?: unknown,
	) {
		super(message);
	}
}

/** fetch() rejects with a TypeError when the network is down (wording differs per browser). */
export function isNetworkError(err: unknown): boolean {
	return err instanceof TypeError && /fetch|network|load failed/i.test(err.message);
}

/** What to tell the person about a caught value: its message when it was written for people, else `fallback`. */
export function errorMessage(err: unknown, fallback: string): string {
	if (isNetworkError(err)) return "Can't connect. Check your internet and try again.";
	// Any other TypeError is a bug in the code, and its message means nothing to a person.
	return err instanceof Error && !(err instanceof TypeError) && err.message
		? err.message
		: fallback;
}

type SuccessStatus = 200 | 201 | 202 | 204 | 205 | 206;
/** Success data type of an RPC endpoint function, e.g. `Data<Api['me']['$get']>`. */
export type Data<F extends (...args: never[]) => Promise<unknown>> = SuccessOf<
	Awaited<ReturnType<F>>
>;
/** The JSON type of the 2xx branch of a Hono RPC response union. */
export type SuccessOf<R> =
	R extends ClientResponse<infer T, infer S, ResponseFormat>
		? Extract<S, SuccessStatus> extends never
			? never
			: T
		: never;

/** Turns a Hono RPC response (or its promise) into success data, or throws ApiRequestError. */
export async function unwrap<R extends ClientResponse<unknown, number, ResponseFormat>>(
	input: R | Promise<R>,
): Promise<SuccessOf<R>> {
	const res = await input;
	if (res.ok) return (res.status === 204 ? undefined : await res.json()) as SuccessOf<R>;
	const body = (await res.json().catch(() => null)) as ApiError | null;
	throw new ApiRequestError(
		res.status,
		body?.error.code ?? 'ERROR',
		body?.error.message ?? res.statusText,
		body?.error.details,
	);
}
