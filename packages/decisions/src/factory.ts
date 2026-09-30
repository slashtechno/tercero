import { readVar, requireVar } from '@tercero/config';
import type { DecisionProvider } from './decision-provider.ts';
import type { LanguageProvider } from './language-provider.ts';
import { ollamaProvider } from './providers/ollama.ts';
import { systemOneHttpProvider } from './providers/system-one-http.ts';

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

export function createLanguageProvider(
	env: NodeJS.ProcessEnv = process.env,
): LanguageProvider | null {
	const baseUrl = readVar('OLLAMA_BASE_URL', env);
	if (!baseUrl) return null;
	return ollamaProvider({ baseUrl, model: requireVar('OLLAMA_MODEL', undefined, env) });
}
