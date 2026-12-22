// Prints every route. `bun run api:routes`. Docs reference this instead of listing routes.
import { app } from './app.ts';

// Hono lists a route once for each of its handlers (`validate` is one), so the Set drops the repeats.
const routes = app.routes.filter((r) => r.method !== 'ALL').map((r) => `${r.path} ${r.method}`);
for (const route of [...new Set(routes)].sort()) console.log(route);
