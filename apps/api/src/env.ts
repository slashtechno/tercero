import { z } from 'zod';

/** Every env var the API reads, in one place. Provider-specific vars are validated by their factories. */
const schema = z.object({
	NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
	API_PORT: z.coerce.number().default(8787),
	API_CORS_ORIGINS: z.string().default('http://localhost:5173'),
	AUTH_PROVIDER: z.string().default('dev'),
	STORAGE_PROVIDER: z.string().default('local'),
});

export const env = schema.parse(process.env);
export const corsOrigins = env.API_CORS_ORIGINS.split(',')
	.map((s) => s.trim())
	.filter(Boolean);
