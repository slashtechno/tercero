import type { Ctx } from '@tercero/core';
import type { Prisma, Suggestion } from '@tercero/db';
import type { Answers, DecisionProvider, LanguageProvider } from '@tercero/decisions';
import { decide } from './policy.ts';
import { questionsFor, stateFor } from './questions.ts';
import { runRules } from './rules.ts';

export type Deps = {
	ctx: Ctx;
	decisions: DecisionProvider | null;
	language: LanguageProvider | null;
};

export type TriageOutcome = {
	provider: string;
	model: string;
	verdict: Prisma.InputJsonValue;
	recommendation: 'APPROVE' | 'REJECT' | 'REVIEW';
	confidence: number;
	autoApply: boolean;
};

type Row = Suggestion & { submittedBy: { trustScore: number } | null };

/** Rules first (free, deterministic), then the decision model. Any failure degrades to REVIEW. */
export async function triageOne(deps: Deps, s: Row): Promise<TriageOutcome> {
	const rules = await runRules(deps.ctx, s);
	let answers: Answers | null = null;
	let provider = 'rules';
	let model = 'v1';

	if (deps.decisions && !rules.hardReject) {
		try {
			answers = await deps.decisions.decide(stateFor(s), questionsFor(s));
			provider = deps.decisions.name;
			model = deps.decisions.model;
		} catch (err) {
			rules.notes.push(
				`decision provider failed: ${err instanceof Error ? err.message : String(err)}`,
			);
		}
	}

	const { recommendation, confidence, autoApply } = decide({
		rules,
		answers,
		trustScore: s.submittedBy?.trustScore ?? 0,
		type: s.type,
	});
	return {
		provider,
		model,
		verdict: { rules, answers } as Prisma.InputJsonValue,
		recommendation,
		confidence,
		autoApply,
	};
}
