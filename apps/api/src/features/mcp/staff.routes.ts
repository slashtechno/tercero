import { createMcpHandler } from '@modelcontextprotocol/server';
import { Hono } from 'hono';
import type { AuthedEnv } from '../../http/context.ts';
import { mcpServer } from './tools.ts';

/** Mounted at /staff/mcp: the address a moderator gives to their AI app. Each request stands alone; nothing is kept. */
export const mcpStaff = new Hono<AuthedEnv>().all('/', (c) =>
	createMcpHandler(() => mcpServer(c.get('ctx'), c.get('principal').userId)).fetch(c.req.raw),
);
