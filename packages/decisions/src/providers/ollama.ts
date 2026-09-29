import { z } from 'zod';
import type { LanguageProvider } from '../language-provider.ts';

/** Ollama chat with structured output (`format` = JSON schema). gemma4 accepts images too. */
export function ollamaProvider(opts: { baseUrl: string; model: string }): LanguageProvider {
	return {
		name: 'ollama',
		model: opts.model,
		async extract({ prompt, schema, images }) {
			const res = await fetch(`${opts.baseUrl.replace(/\/$/, '')}/api/chat`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					model: opts.model,
					stream: false,
					format: z.toJSONSchema(schema),
					options: { temperature: 0 },
					messages: [
						{
							role: 'user',
							content: prompt,
							...(images?.length && {
								images: images.map((b) => Buffer.from(b).toString('base64')),
							}),
						},
					],
				}),
			});
			if (!res.ok) throw new Error(`Ollama request failed: ${res.status} ${await res.text()}`);
			const json = (await res.json()) as { message: { content: string } };
			return schema.parse(JSON.parse(json.message.content));
		},
	};
}
