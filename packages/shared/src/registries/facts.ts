import { z } from 'zod';
import { topics } from './fact-defs.ts';

/** How facts about a place work. The list itself is `fact-defs.ts`. */
export type Fact = {
	key: string;
	label: string;
	/** Worth a place on list rows and in the filters. The value is the icon to show there. */
	quick?: string;
};
export type Topic = {
	key: string;
	label: string;
	facts: readonly Fact[];
	/** An example of a useful note. */
	hint: string;
	/** Only signed-in people get the note (the Wi-Fi password). */
	membersNote?: true;
};

/**
 * What is known about one place, in one flat object: a fact's key holds true or false, a topic's key holds its note.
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
const shapeOf = <T>(field: (schema: z.ZodType<boolean | string>) => T) =>
	Object.fromEntries(factKeys.map((k) => [k.key, field(k.schema)]));

/** Reads stored JSON: known keys with a usable value, in screen order. Anything else (a removed fact) is skipped. */
export function parseFacts(raw: unknown): Facts {
	const stored = (raw ?? {}) as Record<string, unknown>;
	const out: Facts = {};
	for (const { key, schema } of factKeys) {
		const read = schema.safeParse(stored[key]);
		if (read.success && read.data !== '') out[key] = read.data;
	}
	return out;
}

/** Checks what comes in. Unlike `parseFacts` it refuses a wrong value. */
export const factsSchema = z.object(shapeOf((s) => s.optional())).transform(parseFacts);
export const factsPatchSchema = z
	.object(shapeOf((s) => s.nullable().optional()))
	.transform((patch) => ({ ...patch }) as FactsPatch);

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

/** Removes the members-only notes. The API calls this for every caller who is not signed in. */
export function hideMemberNotes(facts: Facts): Facts {
	const hidden = topics.filter((t) => t.membersNote).map((t) => t.key);
	return Object.fromEntries(Object.entries(facts).filter(([key]) => !hidden.includes(key)));
}

/** Whether lists can be filtered on this key. Only facts: filtering on a note could reveal a hidden one. */
export const isFact = (key: string) => topics.some((t) => t.facts.some((f) => f.key === key));

/** One value in words: "Yes", "No", the note, or nothing when unknown. */
export const factText = (v: boolean | string | null | undefined): string =>
	typeof v === 'boolean' ? (v ? 'Yes' : 'No') : (v ?? '');
