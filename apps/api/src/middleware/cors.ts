import { cors } from 'hono/cors';
import { corsOrigins } from '../env.ts';

/** Capacitor webviews use these origins; the web app's origin comes from API_CORS_ORIGINS. */
const capacitorOrigins = [
	'capacitor://localhost',
	'ionic://localhost',
	'http://localhost',
	'https://localhost',
];

export const corsMiddleware = cors({
	origin: (origin) => ([...corsOrigins, ...capacitorOrigins].includes(origin) ? origin : null),
	credentials: true,
	allowHeaders: ['authorization', 'content-type', 'x-dev-user'],
});
