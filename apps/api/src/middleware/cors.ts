import { capacitorOrigins } from '@tercero/config';
import { cors } from 'hono/cors';
import { corsOrigins } from '../env.ts';

/** The web app's origin comes from API_CORS_ORIGINS; the Capacitor webviews' origins are always allowed. */
export const corsMiddleware = cors({
	origin: (origin) => ([...corsOrigins, ...capacitorOrigins].includes(origin) ? origin : null),
	credentials: true,
	allowHeaders: ['authorization', 'content-type', 'x-dev-user'],
});
