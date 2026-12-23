import { z } from 'zod';
import { topics } from './fact-defs.ts';
import type { IconName } from './icons.ts';

/** How facts about a place work. The list itself is `fact-defs.ts`. */
export type Fact = {
	key: string;
	label: string;
	/** How a clear "no" reads. Without it, no is not an answer: it counts as unknown. */
	no?: string;
	/** Worth a place on list rows and in the filters. The value is the icon to show there. */
	quick?: IconName;
	/** A matter of taste, which can differ by person and hour. No public source can settle it. */
	opinion?: true;
};
export type Topic = {
	key: string;
	label: string;
	facts: readonly Fact[];
	/** An example of a useful note. */
	hint: string;
};

/**
 * What is known about one place, in one flat object: a fact's key holds true (or false, if it has a `no`), a topic's key
 * holds its note.
 * A missing key means unknown, which is an honest state for community data.
 */
export type Facts = Record<string, boolean | string>;
/** A change: only the keys it names, and `null` to go back to unknown. */
export type FactsPatch = Record<string, boolean | string | null>;

export const NOTE_MAX = 200;
export const quickFacts = topics.flatMap((t) => t.facts).filter((f) => f.quick);

const value = { fact: z.boolean(), note: z.string().trim().max(NOTE_MAX, 'This note is too long') };
/** Every key that can be stored, in screen order. */
export const factKeys = topics.flatMap((t) => [
	...t.facts.map((f) => ({ key: f.key, label: `${t.label}: ${f.label}`, schema: value.fact })),
	{ key: t.key, label: `${t.label}: note`, schema: value.note },
]);
const withoutNo = new Set(topics.flatMap((t) => t.facts.filter((f) => !f.no).map((f) => f.key)));
/** What an answer says: a "no" to a fact that has none says nothing (undefined). */
export const factAnswer = <T>(key: string, v: T): T | undefined =>
	v === false && withoutNo.has(key) ? undefined : v;

/** One field per key. The labels go along, so an AI app reads what a key such as `work` means. */
const shapeOf = <T extends z.ZodType>(field: (schema: z.ZodType<boolean | string>) => T) =>
	Object.fromEntries(factKeys.map((k) => [k.key, field(k.schema).describe(k.label)]));

/** Reads stored JSON: known keys with a usable value, in screen order. Anything else (a removed fact) is skipped. */
export function parseFacts(raw: unknown): Facts {
	const stored = (raw ?? {}) as Record<string, unknown>;
	const out: Facts = {};
	for (const { key, schema } of factKeys) {
		const read = schema.safeParse(factAnswer(key, stored[key]));
		if (read.success && read.data !== '') out[key] = read.data;
	}
	return out;
}

/** Checks what comes in. Unlike `parseFacts` it refuses a wrong value. */
export const factsSchema = z.object(shapeOf((s) => s.optional())).transform(parseFacts);
export const factsPatchSchema = z
	.object(shapeOf((s) => s.nullable().optional()))
	.transform(
		(patch) =>
			Object.fromEntries(
				Object.entries(patch).map(([key, v]) => [key, factAnswer(key, v) ?? null]),
			) as FactsPatch,
	);

/** The facts after a change. Keys the patch does not name stay, so an old suggestion never undoes newer edits. */
export const applyFactsPatch = (current: Facts, patch: FactsPatch): Facts =>
	parseFacts({ ...current, ...patch });

/** The change that turns `before` into `after`; `{}` when they are equal. */
export const diffFacts = (before: Facts, after: Facts): FactsPatch =>
	Object.fromEntries(
		factKeys
			.filter(({ key }) => before[key] !== after[key])
			.map(({ key }) => [key, after[key] ?? null]),
	);

/** Whether lists can be filtered on this key. Only facts: a note is free text. */
export const isFact = (key: string) => topics.some((t) => t.facts.some((f) => f.key === key));

/** One value in words: "Yes", "No", the note, or nothing when unknown. */
export const factText = (v: boolean | string | null | undefined): string =>
	typeof v === 'boolean' ? (v ? 'Yes' : 'No') : (v ?? '');
