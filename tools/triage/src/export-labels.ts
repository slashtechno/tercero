/**
 * Exports human decisions paired with model verdicts as JSONL — a training set for fine-tuning a decision model.
 * `bun run db:export-labels [--since 2026-01-01] > labels.jsonl`
 */
import { getDb, suggestionsRepo } from '@tercero/db';
import { stateFor } from './questions.ts';

const args = process.argv.slice(2);
const since = new Date(args[args.indexOf('--since') + 1] || '2000-01-01');
const db = getDb();
const rows = await suggestionsRepo(db).listReviewedWithTriage(since);
for (const s of rows) {
	console.log(
		JSON.stringify({
			state: stateFor(s),
			human: s.status,
			model: s.triage?.recommendation,
			verdict: s.triage?.verdict,
		}),
	);
}
console.error(`${rows.length} labeled example(s)`);
await db.$disconnect();
