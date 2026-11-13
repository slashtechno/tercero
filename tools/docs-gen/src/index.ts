/**
 * Generates every doc fragment that has a source of truth in code, so it can never drift:
 *   .env.example + docs/operations.md variables table   ← packages/config/src/spec.ts
 *   docs/api.md roles table                             ← packages/shared/src/registries/roles.ts (roleInfo)
 *   README.md scripts list                              ← root package.json
 * `bun run docs:generate` writes; `bun run docs:check` (inside `bun run check`) fails when stale.
 * Fragments live between `<!-- gen:<name> -->` … `<!-- /gen -->` markers.
 */
import { resolve } from 'node:path';
import { configSpec as raw, type VarSpec } from '@tercero/config';
import { roleInfo, roles } from '@tercero/shared';
import { lintDocs } from './ste-lint.ts';

const root = resolve(import.meta.dirname, '../../..');
const check = process.argv.includes('--check');
const spec: readonly VarSpec[] = raw;
const groups = [...new Set(spec.map((v) => v.group))];
let stale = 0;

function envExample() {
	const lines = [
		'# Generated from packages/config/src/spec.ts — edit the spec, then `bun run docs:generate`.',
		'',
	];
	for (const g of groups) {
		lines.push(`# ── ${g} ${'─'.repeat(Math.max(0, 60 - g.length))}`);
		for (const v of spec.filter((v) => v.group === g)) {
			const req =
				v.required === true
					? ' (required)'
					: typeof v.required === 'string'
						? ` (required when ${v.required})`
						: '';
			// Optional variables without a default stay commented out: unset is their meaningful state.
			const off = v.default === undefined && v.required === undefined ? '# ' : '';
			lines.push(
				`# ${v.description.replace(/`/g, '')}${req}`,
				`${off}${v.key}=${v.default ?? v.example ?? ''}`,
			);
		}
		lines.push('');
	}
	return `${lines.join('\n').trimEnd()}\n`;
}

function requiredText(v: VarSpec) {
	if (v.required === true) return 'yes';
	return typeof v.required === 'string' ? `when ${v.required}` : 'no';
}

function defaultText(v: VarSpec) {
	if (v.default !== undefined) return `\`${v.default}\``;
	return v.secret ? '— (secret)' : '—';
}

function configRow(v: VarSpec) {
	return `| \`${v.key}\` | ${requiredText(v)} | ${defaultText(v)} | ${v.usedBy.join(', ')} | ${v.description} |`;
}

function configTable() {
	const header = [
		'| Variable | Required | Default | Used by | Description |',
		'|---|---|---|---|---|',
	];
	return groups
		.map((g) =>
			['', `### ${g}`, '', ...header, ...spec.filter((v) => v.group === g).map(configRow)].join(
				'\n',
			),
		)
		.join('\n');
}

function rolesTable() {
	const rows = roles.map((r) => `| \`${r}\` | ${roleInfo[r].can} |`);
	return ['', '| Role | Can |', '|---|---|', ...rows].join('\n');
}

async function scriptsList() {
	const pkg = (await Bun.file(resolve(root, 'package.json')).json()) as {
		scripts: Record<string, string>;
	};
	const names = Object.keys(pkg.scripts).filter((s) => !s.startsWith('test:'));
	return `\n\`${names.join('` · `')}\`\n\nRun \`bun run <name>\`; each is one line in the root \`package.json\`.`;
}

async function syncFile(path: string, next: string, label: string) {
	const file = Bun.file(path);
	const current = (await file.exists()) ? await file.text() : '';
	if (current === next) return;
	if (check) {
		stale++;
		console.error(`✖ ${label} is out of date`);
		return;
	}
	await Bun.write(path, next);
	console.log(`✔ wrote ${label}`);
}

async function syncFragment(relPath: string, name: string, body: string) {
	const path = resolve(root, relPath);
	const text = await Bun.file(path).text();
	const re = new RegExp(`(<!-- gen:${name} -->)[\\s\\S]*?(<!-- /gen -->)`);
	if (!re.test(text))
		throw new Error(`${relPath} is missing <!-- gen:${name} --> … <!-- /gen --> markers`);
	await syncFile(path, text.replace(re, `$1\n${body.trim()}\n$2`), `${relPath} [${name}]`);
}

await syncFile(resolve(root, '.env.example'), envExample(), '.env.example');
await syncFragment('docs/operations.md', 'config', configTable());
await syncFragment('docs/api.md', 'roles', rolesTable());
await syncFragment('README.md', 'scripts', await scriptsList());

if (stale) {
	console.error('\nRun: bun run docs:generate');
	process.exit(1);
}
if (check) {
	console.log('✔ generated docs are in sync');
	const problems = lintDocs(root);
	if (problems.length) {
		console.error(`\nProse style (see src/ste-lint.ts):\n${problems.join('\n')}`);
		process.exit(1);
	}
	console.log('✔ docs prose passes the style lint');
}
