import type { z } from 'zod';

/** General LLM used only for extraction/normalization with a strict JSON schema. Never for decisions. */
export interface LanguageProvider {
	readonly name: string;
	readonly model: string;
	extract<T>(args: { prompt: string; schema: z.ZodType<T>; images?: Uint8Array[] }): Promise<T>;
}
