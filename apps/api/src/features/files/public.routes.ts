import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { AppEnv } from '../../http/context.ts';

/** Serves uploads only when STORAGE_PROVIDER=local. Other providers serve from their own CDN. */
export const filesPublic = new Hono<AppEnv>().get('/*', async (c) => {
	const storage = c.get('ctx').storage;
	if (!storage.serve) throw new HTTPException(404);
	const key = c.req.path.replace(/^.*\/files\//, '');
	const res = await storage.serve(key);
	if (!res) throw new HTTPException(404);
	return res;
});
