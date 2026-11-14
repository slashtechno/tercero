import { DomainError } from '@tercero/core';
import { Hono } from 'hono';
import type { AppEnv } from '../../http/context.ts';

/** Serves uploads only when STORAGE_PROVIDER=local. Other providers serve from their own CDN. */
export const filesPublic = new Hono<AppEnv>().get('/*', async (c) => {
	const storage = c.get('ctx').storage;
	if (!storage.serve) throw new DomainError('NOT_FOUND', 'File not found');
	const key = c.req.path.replace(/^.*\/files\//, '');
	const res = await storage.serve(key);
	if (!res) throw new DomainError('NOT_FOUND', 'File not found');
	return res;
});
