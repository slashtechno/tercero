import { type ConfigKey, configSpec, type VarSpec } from './spec.ts';

export { type ConfigKey, configSpec, type VarSpec } from './spec.ts';

// Widen: `as const` narrows away optional fields on individual entries.
const spec: readonly VarSpec[] = configSpec;
const specByKey = new Map(spec.map((v) => [v.key, v]));

/** Value of one variable with the spec default applied. Empty strings count as unset. */
export function readVar(key: ConfigKey, env: NodeJS.ProcessEnv = process.env): string | undefined {
	const raw = env[key];
	if (raw !== undefined && raw !== '') return raw;
	return specByKey.get(key)?.default;
}

/** Like readVar but throws a message that names the condition, e.g. requireVar('S3_BUCKET', 'STORAGE_PROVIDER=s3'). */
export function requireVar(
	key: ConfigKey,
	because?: string,
	env: NodeJS.ProcessEnv = process.env,
): string {
	const v = readVar(key, env);
	if (v === undefined)
		throw new Error(
			`${key} is required${because ? ` when ${because}` : ''} — see docs/configuration.md`,
		);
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
