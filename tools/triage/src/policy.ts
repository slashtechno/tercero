import type { Answers } from '@tercero/decisions';
import { isHighRisk, type RuleHits } from './rules.ts';

/**
 * THE auto-approve policy. Everything the model or rules say passes through here; nothing else
 * decides. Tune thresholds in one place. Conservative on purpose: when unsure → REVIEW (human).
 */
export const thresholds = {
	spamReject: 0.9, // P(spam) above this with high confidence → REJECT
	autoApproveTrust: 3, // submitter trust score needed for any auto-approve
	autoApproveMinConfidence: 0.8,
	minQualityScore: 1.5, // 0..3 scale
	minGoodFaith: 0.8,
	maxSpamForApprove: 0.2,
};

type Input = { rules: RuleHits; answers: Answers | null; trustScore: number; type: string };
type Output = {
	recommendation: 'APPROVE' | 'REJECT' | 'REVIEW';
	confidence: number;
	autoApply: boolean;
};

/** Pulls the three signals the policy reads out of the answers, with safe defaults. */
function signals(answers: Answers) {
	const spam = answers.spam?.type === 'noul' ? answers.spam : null;
	const goodFaith = answers.good_faith?.type === 'noul' ? answers.good_faith : null;
	const quality = answers.quality?.type === 'score' ? answers.quality : null;
	return {
		spam: spam?.noul ?? 1,
		goodFaith: goodFaith?.noul ?? 0,
		quality: quality?.score ?? 0,
		confidence: Math.min(
			spam?.confidence ?? 0,
			goodFaith?.confidence ?? 0,
			quality?.confidence ?? 0,
		),
		spamConfidence: spam?.confidence ?? 0,
	};
}

export function decide({ rules, answers, trustScore, type }: Input): Output {
	if (rules.hardReject) return { recommendation: 'REJECT', confidence: 1, autoApply: true };
	if (!answers) return { recommendation: 'REVIEW', confidence: 0, autoApply: false };

	const s = signals(answers);
	if (s.spam >= thresholds.spamReject && s.spamConfidence >= thresholds.autoApproveMinConfidence) {
		// Humans confirm rejections of real people.
		return { recommendation: 'REJECT', confidence: s.spamConfidence, autoApply: false };
	}

	const looksGood =
		s.goodFaith >= thresholds.minGoodFaith &&
		s.quality >= thresholds.minQualityScore &&
		s.spam < thresholds.maxSpamForApprove;
	if (!looksGood) return { recommendation: 'REVIEW', confidence: s.confidence, autoApply: false };

	// Only low-risk UPDATE_PLACE changes from trusted members are ever applied without a human.
	const lowRiskUpdate =
		type === 'UPDATE_PLACE' && !isHighRisk(rules.touched) && rules.duplicates.length === 0;
	const autoApply =
		lowRiskUpdate &&
		trustScore >= thresholds.autoApproveTrust &&
		s.confidence >= thresholds.autoApproveMinConfidence;
	return { recommendation: 'APPROVE', confidence: s.confidence, autoApply };
}
