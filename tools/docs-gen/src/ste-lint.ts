/**
 * Style lint for prose in README.md and docs/*.md (ASD-STE100 rules we can check by machine):
 *   - a sentence has at most 25 words;
 *   - a few known non-STE words and idioms are not used (add to `avoid` as the team finds more).
 * This is not a full STE validator: it has no approved-word dictionary. Code, tables, headings, generated
 * blocks, and `docs/dumps` are skipped. Run through `bun run docs:check`.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const MAX_WORDS = 25;
const avoid: [RegExp, string][] = [
	[/\butili[sz]e\b/i, 'use "use"'],
	[/\bin order to\b/i, 'use "to"'],
	[/\bprior to\b/i, 'use "before"'],
	[/\bi\.e\.|\be\.g\./i, 'write "that is" or "for example"'],
	[/\bso that\b/i, 'use "so" or split the sentence'],
	[/\bbasically\b|\bsimply\b|\bjust\b/i, 'remove the filler word'],
];

function prose(text: string): string {
	return text
		.replace(/<!-- gen:[\s\S]*?<!-- \/gen -->/g, '')
		.replace(/```[\s\S]*?```/g, '')
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/^\|.*$/gm, '')
		.replace(/^#+ .*$/gm, '')
		.replace(/`[^`]*`/g, 'X')
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
}

export function lintFile(path: string): string[] {
	const problems: string[] = [];
	for (const para of prose(readFileSync(path, 'utf8')).split(/\n\s*\n/)) {
		for (const sentence of para.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/)) {
			const words = sentence.split(' ').filter(Boolean).length;
			if (words > MAX_WORDS) problems.push(`${path}: ${words} words: "${sentence.slice(0, 70)}…"`);
			for (const [re, hint] of avoid)
				if (re.test(sentence)) problems.push(`${path}: ${hint}: "${sentence.slice(0, 70)}…"`);
		}
	}
	return problems;
}

export function lintDocs(root: string): string[] {
	const files = [join(root, 'README.md')];
	for (const f of readdirSync(join(root, 'docs')))
		if (f.endsWith('.md')) files.push(join(root, 'docs', f));
	return files.flatMap(lintFile);
}
