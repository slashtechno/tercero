import { Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { apiUrl, MCP_PATH } from '../../http/api-url.ts';
import type { AppEnv } from '../../http/context.ts';
import { auth } from '../../middleware/context.ts';

/**
 * How an AI app signs a person in. It calls the MCP address, gets a 401 that names the page below, and reads there which
 * sign-in service to send the person to. The token it gets back works for MCP_PATH only (`verifyToken`).
 */
const SIGN_IN_PATH = '/public/mcp-sign-in';
/** What the app may read about the person: their name and email. */
const SCOPES = ['profile', 'email'];

/** Runs before the tier's gate and adds the pointer, and what to ask for, to its 401. */
export const pointToSignIn = createMiddleware<AppEnv>(async (c, next) => {
	await next();
	if (c.res.status === 401)
		c.res.headers.set(
			'WWW-Authenticate',
			`Bearer resource_metadata="${apiUrl(c, SIGN_IN_PATH)}", scope="${SCOPES.join(' ')}"`,
		);
});

/** Mounted at /public/mcp-sign-in. The field names come from the OAuth standard (RFC 9728). */
export const mcpSignIn = new Hono<AppEnv>().get('/', (c) =>
	c.json({
		resource: apiUrl(c, MCP_PATH),
		authorization_servers: auth.oauthIssuer ? [auth.oauthIssuer] : [],
		bearer_methods_supported: ['header'],
		scopes_supported: SCOPES,
	}),
);
