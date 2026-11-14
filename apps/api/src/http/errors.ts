import { DomainError } from '@tercero/core';
import { Prisma } from '@tercero/db';
import type { ApiError } from '@tercero/shared';
import type { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { ZodError } from 'zod';

const domainStatus: Record<DomainError['code'], ContentfulStatusCode> = {
	NOT_FOUND: 404,
	CONFLICT: 409,
	INVALID: 400,
	FORBIDDEN: 403,
	RATE_LIMITED: 429,
	UNAVAILABLE: 503,
	ACCOUNT_DELETED: 401,
};

export function fail(
	c: Context,
	status: ContentfulStatusCode,
	code: string,
	message: string,
	details?: unknown,
) {
	const body: ApiError = { error: { code, message, ...(details !== undefined && { details }) } };
	return c.json(body, status);
}

/** Single mapping from thrown errors → wire format. Registered once in app.ts. */
export function onError(err: Error, c: Context) {
	if (err instanceof DomainError)
		return fail(c, domainStatus[err.code], err.code, err.message, err.details);
	if (err instanceof HTTPException)
		return fail(
			c,
			err.status as ContentfulStatusCode,
			httpCode(err.status),
			err.message || 'Request failed',
		);
	// A schema parse inside a service (stored JSON, suggestion payloads): same envelope as validate().
	if (err instanceof ZodError) return fail(c, 400, 'VALIDATION', 'Invalid request', err.issues);
	if (err instanceof Prisma.PrismaClientKnownRequestError) {
		if (err.code === 'P2003')
			return fail(c, 409, 'IN_USE', 'Record is referenced by other data and cannot be deleted');
		// P2023: a malformed value (for example an id that is not a UUID). A safety net: routes validate ids first.
		if (err.code === 'P2023') return fail(c, 400, 'VALIDATION', 'Invalid request');
		if (err.code === 'P2025') return fail(c, 404, 'NOT_FOUND', 'Record not found');
		if (err.code === 'P2002')
			return fail(c, 409, 'CONFLICT', 'A record with the same unique value already exists');
	}
	console.error(err);
	return fail(c, 500, 'INTERNAL', 'Something went wrong');
}

function httpCode(status: number) {
	return (
		{
			400: 'BAD_REQUEST',
			401: 'UNAUTHORIZED',
			403: 'FORBIDDEN',
			404: 'NOT_FOUND',
			413: 'TOO_LARGE',
			429: 'RATE_LIMITED',
		}[status] ?? 'ERROR'
	);
}
