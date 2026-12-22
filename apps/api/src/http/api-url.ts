import { readVar } from '@tercero/config';
import type { Context } from 'hono';

/** On Vercel the API shares the website's address, under this path (`src/index.ts`). */
export const API_PREFIX = '/api';

/** The public address of an API route. It comes from settings, never from the request's own host, which a caller can fake. */
export const apiUrl = (c: Context, path: string) =>
	(c.req.path.startsWith(`${API_PREFIX}/`)
		? `${readVar('PUBLIC_WEB_ORIGIN')}${API_PREFIX}`
		: readVar('API_PUBLIC_URL')) + path;

/** Where AI apps connect (`features/mcp`). */
export const MCP_PATH = '/staff/mcp';
export const isMcp = (path: string) => path === MCP_PATH || path === API_PREFIX + MCP_PATH;
