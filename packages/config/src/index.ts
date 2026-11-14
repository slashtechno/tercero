import { platformDefaults } from './platform.ts';
import { type ConfigKey, configSpec, type VarSpec } from './spec.ts';

export { platformDefaults } from './platform.ts';
export { type ConfigKey, configSpec, type VarSpec } from './spec.ts';

// Widen: `as const` narrows away optional fields on individual entries.
const spec: readonly VarSpec[] = configSpec;
const specByKey = new Map(spec.map((v) => [v.key, v]));

/** Value of one variable: the environment, else what the platform knows (Vercel), else the spec default. Empty counts as unset. */
export function readVar(key: ConfigKey, env: NodeJS.ProcessEnv = process.env): string | undefined {
	const raw = env[key];
	if (raw !== undefined && raw !== '') return raw;
	return platformDefaults(env)[key] ?? specByKey.get(key)?.default;
}

/** Like readVar but throws. The message names the condition from the spec's `required`, e.g. "when STORAGE_PROVIDER=s3". */
export function requireVar(key: ConfigKey, env: NodeJS.ProcessEnv = process.env): string {
	const v = readVar(key, env);
	if (v === undefined) {
		const condition = specByKey.get(key)?.required;
		throw new Error(
			`${key} is required${typeof condition === 'string' ? ` when ${condition}` : ''} — see docs/configuration.md`,
		);
	}
	return v;
}

/** Snapshot of every variable (defaults applied). Prefer readVar/requireVar in factories; this is for logging/tests. */
export function readConfig(
	env: NodeJS.ProcessEnv = process.env,
): Record<ConfigKey, string | undefined> {
	return Object.fromEntries(configSpec.map((v) => [v.key, readVar(v.key, env)])) as Record<
		ConfigKey,
		string | undefined
	>;
}

/** Origins of the Capacitor webviews (iOS, Android); always allowed next to API_CORS_ORIGINS. */
export const capacitorOrigins = [
	'capacitor://localhost',
	'ionic://localhost',
	'http://localhost',
	'https://localhost',
];

/** API_CORS_ORIGINS as a list. */
export function corsOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
	return (readVar('API_CORS_ORIGINS', env) ?? '')
		.split(',')
		.map((s) => s.trim())
		.filter(Boolean);
}

/**
 * Fills the PUBLIC_* variables the web build needs (SvelteKit inlines them and fails the build when one is missing).
 * Called from apps/web/vite.config.ts before SvelteKit reads the environment.
 * A production build on Vercel must name its sign-in provider, so a forgotten one fails here with a clear message.
 */
export function applyWebBuildEnv(env: NodeJS.ProcessEnv = process.env): void {
	const set = (key: ConfigKey, value: string | undefined) => {
		if (value !== undefined && (env[key] === undefined || env[key] === '')) env[key] = value;
	};
	// The web build names its target and sign-in provider with PUBLIC_ copies of the API's variables.
	set('PUBLIC_BUILD_TARGET', env.BUILD_TARGET);
	set('PUBLIC_AUTH_PROVIDER', env.AUTH_PROVIDER);
	if (
		env.AUTH_PROVIDER &&
		env.PUBLIC_AUTH_PROVIDER &&
		env.AUTH_PROVIDER !== env.PUBLIC_AUTH_PROVIDER
	)
		throw new Error(
			`AUTH_PROVIDER (${env.AUTH_PROVIDER}) and PUBLIC_AUTH_PROVIDER (${env.PUBLIC_AUTH_PROVIDER}) must match`,
		);
	const production = Boolean(env.VERCEL) && env.VERCEL_ENV === 'production';
	if (production && !env.PUBLIC_AUTH_PROVIDER)
		throw new Error('Set PUBLIC_AUTH_PROVIDER=clerk in Vercel (docs/deploying.md, step 4)');
	if (production && env.PUBLIC_AUTH_PROVIDER === 'clerk' && !env.PUBLIC_CLERK_PUBLISHABLE_KEY)
		throw new Error('Set PUBLIC_CLERK_PUBLISHABLE_KEY in Vercel (docs/deploying.md, step 4)');
	for (const [key, value] of Object.entries(platformDefaults(env))) set(key as ConfigKey, value);
	for (const v of spec) if (v.key.startsWith('PUBLIC_')) set(v.key as ConfigKey, v.default);
	// Read by name, so they must exist even when empty.
	set('PUBLIC_CLERK_PUBLISHABLE_KEY', '');
}
