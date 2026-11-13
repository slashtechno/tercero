/**
 * Batch triage: runs on a dev machine (free local models), never in the request path.
 * For each untriaged PENDING suggestion: rules → optional LLM normalization → System One decisions
 * → policy → TriageResult (+ auto-apply when the policy says so).  `bun run triage [--limit N] [--dry]`
 */
import { createCtx, reviewSuggestion } from '@tercero/core';
import { createDecisionProvider, createLanguageProvider } from '@tercero/decisions';
import { triageOne } from './pipeline.ts';

const args = process.argv.slice(2);
const limit = Number(args[args.indexOf('--limit') + 1]) || 50;
const dry = args.includes('--dry');

const ctx = createCtx();
const decisions = createDecisionProvider();
const language = createLanguageProvider();
console.log(
	`triage: decisions=${decisions?.name ?? 'none'} language=${language?.name ?? 'none'} dry=${dry}`,
);

const pending = await ctx.repos.suggestions.listUntriaged(limit);
console.log(`${pending.length} suggestion(s) to triage`);

let applied = 0;
for (const s of pending) {
	const result = await triageOne({ ctx, decisions, language }, s);
	console.log(
		`• ${s.type} ${s.id.slice(0, 8)} → ${result.recommendation} (${(result.confidence * 100).toFixed(0)}%) ${result.autoApply ? '[auto]' : ''}`,
	);
	if (dry) continue;
	// Apply first, then store. A human may have reviewed the suggestion while the batch ran: that is a CONFLICT,
	// and the stored verdict must not claim that the machine applied it.
	let autoApplied = false;
	if (result.autoApply) {
		try {
			await reviewSuggestion(ctx, s.id, {
				decision: result.recommendation === 'APPROVE' ? 'APPROVED' : 'REJECTED',
				note: 'Automatically applied by triage',
				reviewedById: null,
			});
			autoApplied = true;
			applied++;
		} catch (err) {
			console.warn(`  not applied: ${err instanceof Error ? err.message : err}`);
		}
	}
	await ctx.repos.suggestions.upsertTriage(s.id, {
		provider: result.provider,
		model: result.model,
		verdict: result.verdict,
		recommendation: result.recommendation,
		confidence: result.confidence,
		autoApplied,
	});
}
console.log(`done. auto-applied ${applied}.`);
await ctx.db.$disconnect();
