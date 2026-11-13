/**
 * "System One" decision models (Ollama, Laya, TypeSafe Jev) share one wire protocol:
 * POST /v1/systemone { state, questions } → { answers, usage }.
 * They return typed, calibrated answers — never free text. Use for classify / score / yes-no gates.
 */
export type Question =
	| { type: 'choice'; instructions: string; criteria: Record<string, string> }
	| { type: 'score'; instructions: string; criteria: string[] }
	| { type: 'noul'; instructions: string };

export type Questions = Record<string, Question>;

export type Answer =
	| { type: 'choice'; choice: string; probabilities: Record<string, number>; confidence: number }
	| { type: 'score'; score: number; probabilities: number[]; confidence: number }
	| { type: 'noul'; noul: number; confidence: number };

export type Answers = Record<string, Answer>;

export interface DecisionProvider {
	readonly name: string;
	readonly model: string;
	decide(state: unknown, questions: Questions): Promise<Answers>;
}
