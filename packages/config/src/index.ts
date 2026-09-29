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
			`${key} is required${because ? ` when ${because}` : ''} — see docs/operations.md`,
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
