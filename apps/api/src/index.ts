// Vercel zero-config entry: `src/index.ts` must default-export the Hono app.
// For Bun / Docker use `src/serve.ts` (adds the port).
import { app } from './app.ts';

export default app;
