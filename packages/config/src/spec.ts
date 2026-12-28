/**
 * THE list of environment variables. `.env.example` and the table in docs/configuration.md are generated
 * from it (`bun run docs:generate`); `bun run check` fails if they drift. Code reads values through
 * `config` / `requireVar` in index.ts, never `process.env` directly.
 */
import { backupSpec } from './spec-backups.ts';

export type VarSpec = {
	key: string;
	group: Group;
	description: string;
	/** Applied when the variable is unset. Omit for secrets and for values that must be chosen. */
	default?: string;
	/** `true` = always required; a string = required only under that condition (documented, enforced by the factory). */
	required?: true | string;
	/** Example value for .env.example when there is no default. */
	example?: string;
	secret?: boolean;
	usedBy: ('api' | 'web' | 'db' | 'tools' | 'web-build' | 'backup')[];
};

export type Group = 'Database' | 'API' | 'Auth' | 'Storage' | 'Email' | 'Web' | 'Backups';

export const configSpec = [
	// ── Database
	{
		key: 'DATABASE_URL',
		group: 'Database',
		description: 'Postgres connection string.',
		required: true,
		example: 'postgresql://tercero:tercero@localhost:5433/tercero',
		usedBy: ['db', 'api', 'tools', 'backup'],
	},

	{
		key: 'DATABASE_URL_UNPOOLED',
		group: 'Database',
		description:
			"Direct (not pooled) connection string. Migrations use it when set. Neon's Vercel integration sets it. Without it, migrations use `DATABASE_URL`, which must then not be a pooled connection.",
		usedBy: ['db'],
	},

	// ── API
	{
		key: 'NODE_ENV',
		group: 'API',
		description:
			'Set by the platform / Dockerfile, never in `.env`. `production` refuses the dev auth provider and localhost URLs.',
		usedBy: ['api'],
	},
	{
		key: 'API_PORT',
		group: 'API',
		description: 'Port for the Bun/Docker server (`src/serve.ts`). Ignored on Vercel.',
		default: '8787',
		usedBy: ['api'],
	},
	{
		key: 'API_PUBLIC_URL',
		group: 'API',
		description:
			'Public base URL of the API; used for the links to `local` photos and for the address where AI apps sign in. Required in production, except on Vercel, where the API shares the address of the site.',
		default: 'http://localhost:8787',
		usedBy: ['api'],
	},
	{
		key: 'API_CORS_ORIGINS',
		group: 'API',
		description:
			'Comma-separated browser origins allowed to call the API. Capacitor origins are always allowed. Set automatically on Vercel (the same origin as the site).',
		default: 'http://localhost:5173',
		usedBy: ['api'],
	},

	// ── Auth
	{
		key: 'ADMIN_EMAILS',
		group: 'Auth',
		description:
			'Comma-separated emails. A signed-in user with one of these emails, verified by the sign-in provider, becomes ADMIN. Never works with the `dev` provider.',
		required: 'NODE_ENV=production',
		example: 'you@example.com',
		usedBy: ['api'],
	},
	{
		key: 'AUTH_PROVIDER',
		group: 'Auth',
		description:
			'`dev` (header `x-dev-user`; refused unless every `API_CORS_ORIGINS` entry is localhost or a private-network address) or `clerk`. The web build reads this too (as `PUBLIC_AUTH_PROVIDER`) and refuses a different value.',
		default: 'dev',
		usedBy: ['api', 'web-build'],
	},
	{
		key: 'CLERK_SECRET_KEY',
		group: 'Auth',
		description: 'Clerk backend key.',
		required: 'AUTH_PROVIDER=clerk',
		secret: true,
		usedBy: ['api'],
	},
	{
		key: 'CLERK_PUBLISHABLE_KEY',
		group: 'Auth',
		description: 'Clerk publishable key (server side; the web uses the PUBLIC_ copy).',
		required: 'AUTH_PROVIDER=clerk',
		usedBy: ['api'],
	},
	{
		key: 'CLERK_WEBHOOK_SIGNING_SECRET',
		group: 'Auth',
		description:
			'Signing secret of the Clerk webhook that reports deleted accounts. Unset: someone who deletes their account in Clerk keeps their name and email here until an admin deletes them in *Admin → Maintenance*.',
		secret: true,
		usedBy: ['api'],
	},

	// ── Storage
	{
		key: 'STORAGE_PROVIDER',
		group: 'Storage',
		description:
			'Where photos go. Unset or `none`: photos are off and the app still runs. `local`: disk, served by the API (local dev and Docker only). `s3`: any S3-compatible bucket (Garage, R2, B2, MinIO, AWS); use this on Vercel.',
		example: 's3',
		usedBy: ['api'],
	},
	{
		key: 'STORAGE_LOCAL_DIR',
		group: 'Storage',
		description: 'Upload folder for the `local` provider.',
		default: './data/uploads',
		usedBy: ['api'],
	},
	{
		key: 'S3_ENDPOINT',
		group: 'Storage',
		description:
			'S3-compatible endpoint, e.g. `https://<account>.r2.cloudflarestorage.com` or `http://localhost:9000`.',
		required: 'STORAGE_PROVIDER=s3',
		example: 'http://localhost:9000',
		usedBy: ['api'],
	},
	{
		key: 'S3_REGION',
		group: 'Storage',
		description: 'Region; use `auto` or `garage` or `us-east-1` as your service says.',
		default: 'auto',
		usedBy: ['api'],
	},
	{
		key: 'S3_BUCKET',
		group: 'Storage',
		description: 'Bucket name.',
		required: 'STORAGE_PROVIDER=s3',
		example: 'tercero',
		usedBy: ['api'],
	},
	{
		key: 'S3_ACCESS_KEY_ID',
		group: 'Storage',
		description: 'Access key.',
		required: 'STORAGE_PROVIDER=s3',
		example: 'minio',
		usedBy: ['api'],
	},
	{
		key: 'S3_SECRET_ACCESS_KEY',
		group: 'Storage',
		description: 'Secret key.',
		required: 'STORAGE_PROVIDER=s3',
		secret: true,
		example: 'minio123',
		usedBy: ['api'],
	},
	{
		key: 'S3_PUBLIC_BASE_URL',
		group: 'Storage',
		description: 'Public URL prefix for objects (bucket public URL or CDN).',
		required: 'STORAGE_PROVIDER=s3',
		example: 'http://localhost:9000/tercero',
		usedBy: ['api'],
	},

	// ── Email
	{
		key: 'EMAIL_PROVIDER',
		group: 'Email',
		description:
			'`log` (print to the API console) or `resend`. In-app notifications work either way; this only controls email.',
		default: 'log',
		usedBy: ['api'],
	},
	{
		key: 'RESEND_API_KEY',
		group: 'Email',
		description: 'Resend API key (resend.com → API Keys).',
		required: 'EMAIL_PROVIDER=resend',
		secret: true,
		usedBy: ['api'],
	},
	{
		key: 'EMAIL_FROM',
		group: 'Email',
		description:
			'Sender address; its domain must be verified in Resend (production refuses the localhost default).',
		default: 'Tercero <no-reply@localhost>',
		usedBy: ['api'],
	},

	// ── Web (PUBLIC_* is inlined into the browser bundle at build time)
	{
		key: 'PUBLIC_API_BASE_URL',
		group: 'Web',
		description:
			'API base URL the browser and the Capacitor app call. Set automatically on Vercel (`/api`, same origin). For Docker or the mobile build: the full URL, e.g. `https://example.com/api` or `https://api.example.com`.',
		default: 'http://localhost:8787',
		usedBy: ['web'],
	},
	{
		key: 'PUBLIC_WEB_ORIGIN',
		group: 'Web',
		description:
			'Public origin of the website. Set automatically on Vercel (the production domain, or the deployment URL on previews). Used for share links (the native app has no web origin of its own) and by the API for links in emails, so set it on both.',
		default: 'http://localhost:5173',
		usedBy: ['web', 'api'],
	},
	{
		key: 'PUBLIC_AUTH_PROVIDER',
		group: 'Web',
		description:
			'`dev` or `clerk`. Defaults to `AUTH_PROVIDER`. A build where the two differ fails.',
		default: 'dev',
		usedBy: ['web'],
	},
	{
		key: 'PUBLIC_CLERK_PUBLISHABLE_KEY',
		group: 'Web',
		description: 'Clerk publishable key for the browser SDK.',
		required: 'PUBLIC_AUTH_PROVIDER=clerk',
		usedBy: ['web', 'web-build'],
	},
	{
		key: 'PUBLIC_MAP_TILE_URL',
		group: 'Web',
		description:
			'Map tile URL template, for example `https://tiles.example.com/{z}/{x}/{y}.png`. Unset uses the public OpenStreetMap server, which is for light use only. Set a tile service before real traffic.',
		example: 'https://tiles.example.com/{z}/{x}/{y}.png',
		usedBy: ['web', 'web-build'],
	},
	{
		key: 'PUBLIC_MAP_ATTRIBUTION',
		group: 'Web',
		description:
			'HTML credit line for the tile service. Required by most services. Pair it with `PUBLIC_MAP_TILE_URL`.',
		example: '&copy; Example Maps',
		usedBy: ['web', 'web-build'],
	},
	{
		key: 'PUBLIC_GEOCODER_URL',
		group: 'Web',
		description:
			'Address-search service (Nominatim API) behind the city and place location pickers. Unset uses the public OpenStreetMap server, which allows about one request per second. Set your own before real traffic.',
		example: 'https://geocode.example.com',
		usedBy: ['web', 'web-build'],
	},
	{
		key: 'PUBLIC_ANALYTICS_PROVIDER',
		group: 'Web',
		description:
			'Counts page views. `vercel`: Vercel Web Analytics, which must also be enabled in the Vercel project. Unset: nothing is counted. Leave it unset for Docker and the mobile build.',
		example: 'vercel',
		usedBy: ['web', 'web-build'],
	},
	{
		key: 'PUBLIC_BUILD_TARGET',
		group: 'Web',
		description:
			'Runtime hint; `capacitor` turns SSR off. Defaults to `BUILD_TARGET`, so set only that.',
		default: 'vercel',
		usedBy: ['web', 'web-build'],
	},
	{
		key: 'BUILD_TARGET',
		group: 'Web',
		description:
			'Adapter: `vercel`, `node` (Docker) or `capacitor` (static SPA for the native app).',
		default: 'vercel',
		usedBy: ['web-build'],
	},

	...backupSpec,
] as const satisfies readonly VarSpec[];

export type ConfigKey = (typeof configSpec)[number]['key'];
