import type { DecisionProvider } from './decision-provider.ts';
import type { LanguageProvider } from './language-provider.ts';
import { ollamaProvider } from './providers/ollama.ts';
import { systemOneHttpProvider } from './providers/system-one-http.ts';

export function createDecisionProvider(
	env: NodeJS.ProcessEnv = process.env,
): DecisionProvider | null {
	if (!env.DECISIONS_BASE_URL) return null;
	return systemOneHttpProvider({
		baseUrl: env.DECISIONS_BASE_URL,
		apiKey: env.DECISIONS_API_KEY || undefined,
		model: env.DECISIONS_MODEL,
	});
}

export function createLanguageProvider(
	env: NodeJS.ProcessEnv = process.env,
): LanguageProvider | null {
	if (!env.OLLAMA_BASE_URL) return null;
	return ollamaProvider({ baseUrl: env.OLLAMA_BASE_URL, model: env.OLLAMA_MODEL ?? 'gemma4:e2b' });
}
