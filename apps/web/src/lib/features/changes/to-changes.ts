import {
	factAnswer,
	factKeys,
	type LatLng,
	type PlacePatch,
	type WeeklyHours,
	weeklyHoursSchema,
} from '@tercero/shared';
import { fieldLabels } from './field-labels.ts';

/**
 * One changed field, ready to draw: each kind has its own component in this folder. `before` is what it was. It is null
 * when that was empty or unknown, and undefined when nothing is compared (a new place).
 */
export type Change = { key: string; label: string } & Drawn;
type Drawn =
	| { kind: 'value' | 'text'; before?: string | null; after: string | null }
	| { kind: 'hours'; before?: WeeklyHours | null; after: WeeklyHours | null }
	| { kind: 'set'; added: string[]; removed: string[]; kept: string[] }
	| { kind: 'pin'; before?: LatLng; after: LatLng };

type Text = string | null;
type Named = { slug: string; name: string }[];
type Place = Partial<Omit<PlacePatch, 'attributes'>> & { attributes?: Record<string, unknown> };

const nameOf = (list: Named, slug: string) => list.find((x) => x.slug === slug)?.name ?? slug;

/** Not `parseHours`: that drops special dates which are over, and a record of an old change must still show them. */
function readHours(raw: unknown): WeeklyHours | null {
	const read = weeklyHoursSchema.safeParse(raw);
	return read.success ? read.data : null;
}
/** A fact's answer or a topic's note. */
const answer = (v: unknown): Text =>
	typeof v === 'boolean' ? (v ? 'Yes' : 'No') : ((v as string) ?? null) || null;

type Names = { categories: Named; tags: Named };

/** A value or text, or nothing when it says the same as before. */
const words = (kind: 'value' | 'text', compared: boolean, was: Text, is: Text): Drawn | null =>
	was === is ? null : { kind, before: compared ? was : undefined, after: is };

function pinChange(was: LatLng | undefined, is: LatLng): Drawn | null {
	return was?.lat === is.lat && was?.lng === is.lng
		? null
		: { kind: 'pin', before: was, after: is };
}

function hoursChange(compared: boolean, was: WeeklyHours | null, is: WeeklyHours | null) {
	if (JSON.stringify(was) === JSON.stringify(is)) return null;
	return { kind: 'hours', before: compared ? was : undefined, after: is } as Drawn;
}

function tagChange(was: string[], is: string[], tags: Named): Drawn | null {
	const named = (slugs: string[]) => slugs.map((slug) => nameOf(tags, slug));
	const added = named(is.filter((t) => !was.includes(t)));
	const removed = named(was.filter((t) => !is.includes(t)));
	const kept = named(is.filter((t) => was.includes(t)));
	return added.length || removed.length ? { kind: 'set', added, removed, kept } : null;
}

function fieldChange(key: string, before: Place | null, after: Place, names: Names) {
	switch (key) {
		case 'location':
			return pinChange(before?.location, after.location as LatLng);
		case 'hours':
			return hoursChange(before !== null, readHours(before?.hours), readHours(after.hours));
		case 'tagSlugs':
			return tagChange(before?.tagSlugs ?? [], after.tagSlugs ?? [], names.tags);
	}
	const read = (place: Place | null): Text => {
		const value = place?.[key as keyof Place] as string | undefined;
		return (key === 'categorySlug' && value ? nameOf(names.categories, value) : value) || null;
	};
	const kind = key === 'description' ? 'text' : 'value';
	return words(kind, before !== null, read(before), read(after));
}

function factChange(key: string, before: Place | null, after: Place) {
	const [was, is] = [before, after].map((p) => factAnswer(key, p?.attributes?.[key]));
	// A yes or no is a value; a note is prose, where a single changed word matters.
	const kind = typeof (is ?? was) === 'string' ? 'text' : 'value';
	return words(kind, before !== null, answer(was), answer(is));
}

/**
 * What `after` changes, field by field in reading order. With `before` (the place as it was) only real differences are
 * returned; without it, everything that is filled in. Fields that `after` does not name stay as they are.
 */
export function toChanges(before: Place | null, after: Place, names: Names): Change[] {
	const fields = Object.entries(fieldLabels)
		.filter(([key]) => key in after)
		.map(([key, label]) => ({ key, label, change: fieldChange(key, before, after, names) }));
	const facts = factKeys
		.filter(({ key }) => key in (after.attributes ?? {}))
		.map(({ key, label }) => ({ key, label, change: factChange(key, before, after) }));
	return [...fields, ...facts].flatMap(({ key, label, change }) =>
		change ? [{ key, label, ...change }] : [],
	);
}
