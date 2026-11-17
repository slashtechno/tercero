/**
 * Generates every doc fragment that has a source of truth in code, so it can never drift:
 *   .env.example + docs/configuration.md variables table   ← packages/config/src/spec.ts
 *   docs/api.md request-limits table                             ← packages/shared/src/registries/rate-limits.ts
 *   docs/architecture.md module table                   ← the `description` in each package.json
 *   docs/roles-and-auth.md roles table                            ← packages/shared/src/registries/roles.ts (roleInfo)
 * `docs:check` also fails when a doc names a repo file or folder that does not exist (stale path).
 * `bun run docs:generate` writes; `bun run docs:check` (inside `bun run check`) fails when stale.
 * Fragments live between `<!-- gen:<name> -->` … `<!-- /gen -->` markers.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { configSpec as raw, type VarSpec } from '@tercero/config';
import { rateLimitBasis, rateLimitScopes, rateLimits, roleInfo, roles } from '@tercero/shared';

const root = resolve(import.meta.dirname, '../../..');
const check = process.argv.includes('--check');
const spec: readonly VarSpec[] = raw;
const groups = [...new Set(spec.map((v) => v.group))];
const byGroup = (g: string) => spec.filter((v) => v.group === g);
let stale = 0;

function envExample() {
	const lines = [
		'# Generated from packages/config/src/spec.ts — edit the spec, then `bun run docs:generate`.',
		'',
	];
	for (const g of groups) {
		lines.push(`# ── ${g} ${'─'.repeat(Math.max(0, 60 - g.length))}`);
		for (const v of byGroup(g)) {
			const req = v.required === undefined ? '' : ` (${requiredText(v, 'required')})`;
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

/** "yes" / "when X" / "no" for the table; `yes` is spelled "required" in .env.example comments. */
function requiredText(v: VarSpec, yes = 'yes') {
	if (v.required === true) return yes;
	return typeof v.required === 'string'
		? `${yes === 'yes' ? '' : 'required '}when ${v.required}`
		: 'no';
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
		.map((g) => ['', `### ${g}`, '', ...header, ...byGroup(g).map(configRow)].join('\n'))
		.join('\n');
}

function rolesTable() {
	const rows = roles.map((r) => `| \`${r}\` | ${roleInfo[r].can} |`);
	return ['', '| Role | Can |', '|---|---|', ...rows].join('\n');
}

function rateLimitsTable() {
	const rows = rateLimits.map((r) => {
		const scope = rateLimitScopes[r.scope];
		return `| ${scope.applies} | ${rateLimitBasis[scope.by]} | ${r.limit} per ${r.windowSeconds} s |`;
	});
	return ['', '| Requests counted | Counted per | Limit |', '|---|---|---|', ...rows].join('\n');
}

/** One row per app, package and tool, from the `description` in its package.json. */
function modulesTable() {
	const rows: string[] = [];
	for (const group of ['apps', 'packages', 'tools']) {
		for (const dir of readdirSync(resolve(root, group)).sort()) {
			const file = resolve(root, group, dir, 'package.json');
			if (!existsSync(file)) continue;
			const { description } = JSON.parse(readFileSync(file, 'utf8')) as { description?: string };
			if (!description) throw new Error(`${group}/${dir}/package.json needs a "description"`);
			rows.push(`| \`${group}/${dir}\` | ${description} |`);
		}
	}
	return ['', '| Directory | What it is |', '|---|---|', ...rows].join('\n');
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
await syncFragment('docs/configuration.md', 'config', configTable());
await syncFragment('docs/roles-and-auth.md', 'roles', rolesTable());
await syncFragment('docs/api.md', 'limits', rateLimitsTable());
await syncFragment('docs/architecture.md', 'modules', modulesTable());

/** True for a path `.gitignore` covers (for example `mobile/ios`): generated on a developer machine, so absent in CI. */
const isGitIgnored = (path: string) => {
	// Without git (a source tarball) nothing counts as ignored, and the path error names the missing file.
	try {
		// The slash form matches `.gitignore` entries that end in `/`, which git only applies to directories it can see.
		return [path, `${path}/`].some(
			(p) =>
				Bun.spawnSync(['git', 'check-ignore', '-q', p], { cwd: root, stderr: 'ignore' })
					.exitCode === 0,
		);
	} catch {
		return false;
	}
};

/**
 * Every `backticked/repo/path` in the docs must exist. Placeholders (<x>, [x], *, …), build output (`build*`) and
 * git-ignored paths are skipped.
 */
async function checkPaths() {
	// Every top-level folder, so a new one is checked without editing this list.
	const folders = readdirSync(root, { withFileTypes: true })
		.filter((e) => e.isDirectory() && e.name !== 'node_modules')
		.map((e) => e.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
	const roots = new RegExp(`^(${folders.join('|')})/`);
	const files = [
		'README.md',
		...readdirSync(resolve(root, 'docs'))
			.filter((f) => f.endsWith('.md'))
			.map((f) => `docs/${f}`),
	];
	for (const file of files) {
		const text = await Bun.file(resolve(root, file)).text();
		for (const m of text.matchAll(/`([^`\s]+)`/g)) {
			const path = (m[1] ?? '').replace(/[:#(].*$/, '').replace(/\/$/, '');
			if (!roots.test(path) || /[<>[\]*…{}]|\/build/.test(path)) continue;
			if (!existsSync(resolve(root, path)) && !isGitIgnored(path)) {
				stale++;
				console.error(`✖ ${file} mentions ${path}, which does not exist`);
			}
		}
	}
}
if (check) await checkPaths();

if (stale) {
	console.error('\nRun: bun run docs:generate');
	process.exit(1);
}
if (check) console.log('✔ generated docs are in sync');
