// Vercel entry (Vercel Services): the service receives the original URL, so the API answers under `/api`.
// For Bun / Docker use `src/serve.ts`, which serves the same app without the prefix.
import { Hono } from 'hono';
import { app } from './app.ts';

export const API_PREFIX = '/api';

export default new Hono().route(API_PREFIX, app);
