import { readVar } from '@tercero/config';
import type { DecisionProvider } from './decision-provider.ts';
import { systemOneHttpProvider } from './providers/system-one-http.ts';

/** Returns null when `DECISIONS_BASE_URL` is unset: triage then runs its rules only. */
export function createDecisionProvider(
	env: NodeJS.ProcessEnv = process.env,
): DecisionProvider | null {
	const baseUrl = readVar('DECISIONS_BASE_URL', env);
	if (!baseUrl) return null;
	return systemOneHttpProvider({
		baseUrl,
		apiKey: readVar('DECISIONS_API_KEY', env),
		model: readVar('DECISIONS_MODEL', env),
	});
}
