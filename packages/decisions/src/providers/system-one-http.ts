import type { Answer, Answers, DecisionProvider, Questions } from '../decision-provider.ts';

type Options = { baseUrl: string; apiKey?: string; model?: string };

/** Works with any server that speaks System One (Ollama, laya-serve, TypeSafe Jev): change baseUrl, apiKey and model. */
export function systemOneHttpProvider(opts: Options): DecisionProvider {
	return {
		name: 'system-one-http',
		model: opts.model ?? 'default',
		async decide(state, questions) {
			const res = await fetch(`${opts.baseUrl.replace(/\/$/, '')}/v1/systemone`, {
				method: 'POST',
				headers: {
					'content-type': 'application/json',
					...(opts.apiKey && { authorization: `Bearer ${opts.apiKey}` }),
				},
				body: JSON.stringify({ state, questions, ...(opts.model && { model: opts.model }) }),
			});
			if (!res.ok) throw new Error(`System One request failed: ${res.status} ${await res.text()}`);
			const json = (await res.json()) as { answers: Record<string, Record<string, unknown>> };
			return normalize(json.answers, questions);
		},
	};
}

function normalize(raw: Record<string, Record<string, unknown>>, questions: Questions): Answers {
	const out: Answers = {};
	for (const [key, q] of Object.entries(questions)) {
		const a = raw[key];
		if (!a) throw new Error(`missing answer for "${key}"`);
		const confidence = Number(a.confidence ?? 0);
		let answer: Answer;
		if (q.type === 'choice') {
			answer = {
				type: 'choice',
				choice: String(a.choice),
				probabilities: a.probabilities as Record<string, number>,
				confidence,
			};
		} else if (q.type === 'score') {
			answer = {
				type: 'score',
				score: Number(a.score),
				probabilities: (a.probabilities as number[]) ?? [],
				confidence,
			};
		} else {
			answer = { type: 'noul', noul: Number(a.noul), confidence };
		}
		out[key] = answer;
	}
	return out;
}
