/**
 * Consistency report. FK cascades make classic orphans impossible, so this checks the things
 * the database cannot: soft-deleted users with live data, images whose object is missing, stale
 * pending work. Exit code 1 if anything needs attention. `bun run db:doctor [--fix]`
 */
import { getDb } from '@tercero/db';
import { checks } from './checks.ts';

const fix = process.argv.includes('--fix');
const db = getDb();
let problems = 0;

for (const check of checks) {
	const result = await check.run(db);
	const status = result.count === 0 ? '✔' : fix && check.fix ? '🔧' : '✖';
	console.log(
		`${status} ${check.name}: ${result.count}${result.detail ? ` — ${result.detail}` : ''}`,
	);
	if (result.count > 0) {
		if (fix && check.fix) await check.fix(db);
		else problems += result.count;
	}
}

await db.$disconnect();
if (problems) {
	console.log(
		`\n${problems} item(s) need attention. Re-run with --fix to apply automatic repairs where available.`,
	);
	process.exit(1);
}
console.log('\nAll clear.');
