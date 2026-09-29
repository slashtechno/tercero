import type { Answers } from '@tercero/decisions';
import { describe, expect, it } from 'vitest';
import { decide } from './policy.ts';
import type { RuleHits } from './rules.ts';

const rules = (o: Partial<RuleHits> = {}): RuleHits => ({
	hardReject: false,
	duplicates: [],
	hasLinks: false,
	tooShort: false,
	touched: [],
	notes: [],
	...o,
});
const good: Answers = {
	spam: { type: 'noul', noul: 0.05, confidence: 0.95 },
	good_faith: { type: 'noul', noul: 0.95, confidence: 0.9 },
	quality: { type: 'score', score: 2.4, probabilities: [], confidence: 0.9 },
};

describe('triage policy', () => {
	it('never auto-applies without a model answer', () => {
		expect(
			decide({ rules: rules(), answers: null, trustScore: 99, type: 'UPDATE_PLACE' }),
		).toMatchObject({ recommendation: 'REVIEW', autoApply: false });
	});
	it('auto-rejects hard rule hits', () => {
		expect(
			decide({
				rules: rules({ hardReject: true }),
				answers: null,
				trustScore: 0,
				type: 'NEW_PLACE',
			}),
		).toMatchObject({ recommendation: 'REJECT', autoApply: true });
	});
	it('recommends approval but never auto-applies new places', () => {
		expect(
			decide({ rules: rules(), answers: good, trustScore: 10, type: 'NEW_PLACE' }),
		).toMatchObject({ recommendation: 'APPROVE', autoApply: false });
	});
	it('auto-applies low-risk updates from trusted members only', () => {
		const low = rules({ touched: ['attributes.wifi'] });
		expect(
			decide({ rules: low, answers: good, trustScore: 5, type: 'UPDATE_PLACE' }).autoApply,
		).toBe(true);
		expect(
			decide({ rules: low, answers: good, trustScore: 0, type: 'UPDATE_PLACE' }).autoApply,
		).toBe(false);
		expect(
			decide({
				rules: rules({ touched: ['name'] }),
				answers: good,
				trustScore: 5,
				type: 'UPDATE_PLACE',
			}).autoApply,
		).toBe(false);
	});
});
