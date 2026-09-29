// Prints every route with its tier. `bun run api:routes`. Docs reference this instead of listing routes.
import { app } from './app.ts';

const rows = app.routes
	.filter((r) => r.method !== 'ALL')
	.map((r) => ({ tier: r.path.split('/')[1] ?? '', method: r.method, path: r.path }))
	.sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method));
console.table(rows);
