import { Hono } from 'hono';
import type { AppEnv } from '../../http/context.ts';

export const taxonomyPublic = new Hono<AppEnv>()
	.get('/categories', async (c) => c.json(await c.get('ctx').repos.taxonomy.listCategories()))
	.get('/tags', async (c) => c.json(await c.get('ctx').repos.taxonomy.listTags()));
