import { app } from './app.ts';
import { env } from './env.ts';

export default { port: env.API_PORT, fetch: app.fetch };
console.log(
	`tercero api listening on http://localhost:${env.API_PORT} (auth=${env.AUTH_PROVIDER}, storage=${env.STORAGE_PROVIDER})`,
);
