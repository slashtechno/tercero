import { brand } from '@tercero/shared';

/** Where display settings are saved. Its own file because hooks.server.ts also needs it (see app.html). */
export const PREFS_KEY = `${brand.slug}:prefs`;
