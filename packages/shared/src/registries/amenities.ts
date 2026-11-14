import { z } from 'zod';
import { amenityDefs } from './amenity-defs.ts';

/**
 * Amenity registry. The list is in `amenity-defs.ts`; this file has the types and the helpers.
 * A new entry appears in the Place.attributes schema, the suggestion diff, the place page, the edit form,
 * and the list filters. To remove one, delete the entry. Old stored values are ignored.
 */
export type AmenityGroup = 'cost' | 'facilities' | 'access' | 'vibe';

export const amenityGroups: Record<AmenityGroup, string> = {
	cost: 'Cost',
	facilities: 'Facilities',
	access: 'Access',
	vibe: 'Vibe',
};

type Base = {
	key: string;
	label: string;
	icon: string;
	group: AmenityGroup;
	/** Show and keep this field only while the parent field has a value. */
	requires?: string;
	/** Hide and drop this field while the parent field has exactly this value (e.g. "purchase required" when free). */
	hiddenWhen?: { key: string; value: string | boolean };
	/** `members`: the API sends this value only to signed-in users. */
	visibility?: 'members';
	/** Show a one-tap filter chip for this yes/no field in the place list. */
	quick?: true;
};
export type AmenityDef =
	| (Base & { kind: 'bool' })
	| (Base & { kind: 'enum'; options: readonly { value: string; label: string }[] })
	| (Base & { kind: 'text'; placeholder: string });

export const amenities: readonly AmenityDef[] = amenityDefs;
export type AmenityKey = (typeof amenityDefs)[number]['key'];

function fieldSchema(def: AmenityDef) {
	switch (def.kind) {
		case 'bool':
			return z.boolean();
		case 'enum':
			return z.enum(def.options.map((o) => o.value) as [string, ...string[]]);
		case 'text':
			return z.string().trim().min(1).max(200);
	}
}

const amenitiesShape = z
	.object(Object.fromEntries(amenities.map((a) => [a.key, fieldSchema(a).optional()])))
	.strip();
export type Amenities = z.infer<typeof amenitiesShape>;

/**
 * Every amenity is optional: "unknown" is a valid, honest state for community data. Answers that do not apply
 * (see `isApplicable`) are dropped, so they are never stored. A form hides such a field but may still hold its value.
 */
export const amenitiesSchema = amenitiesShape.transform(
	(attrs): Amenities => parseAmenities(attrs),
);

/** A value counts as "set" when it is true, a non-empty text, or an enum value other than 'none'. */
export function isSet(value: unknown): boolean {
	return (
		value !== undefined && value !== null && value !== false && value !== '' && value !== 'none'
	);
}

/** Whether a field applies, given the other answers. Forms hide a field that does not, and parsing drops it. */
export function isApplicable(def: AmenityDef, attrs: Record<string, unknown>): boolean {
	if (def.requires && !isSet(attrs[def.requires])) return false;
	return !def.hiddenWhen || attrs[def.hiddenWhen.key] !== def.hiddenWhen.value;
}

/**
 * Reads stored attributes JSON. Keeps only registry keys with valid values, in registry order.
 * Unknown keys, invalid values, and fields that do not apply (see `isApplicable`) are dropped.
 */
export function parseAmenities(raw: unknown): Amenities {
	const input = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
	const out: Record<string, unknown> = {};
	for (const a of amenities) {
		const r = fieldSchema(a).safeParse(input[a.key]);
		if (r.success && isApplicable(a, out)) out[a.key] = r.data;
	}
	return out as Amenities;
}

/** Removes the `members` fields. The API calls this for every caller who is not signed in. */
export function hideMemberOnly(attrs: Amenities): Amenities {
	const out: Record<string, unknown> = { ...attrs };
	for (const a of amenities) if (a.visibility === 'members') delete out[a.key];
	return out as Amenities;
}

/**
 * Whether `key=value` is an allowed list filter. Only known yes/no and choice fields can filter. Free-text fields and
 * members-only fields cannot: a filter on a hidden value would reveal it to anyone who guesses.
 */
export function isFilterableAmenity(entry: string): boolean {
	return parseAmenityFilter(entry) !== null;
}

/** `key=value` as the stored value to match (a boolean for yes/no fields), or null when the filter is not allowed. */
export function parseAmenityFilter(entry: string): { key: string; value: boolean | string } | null {
	const eq = entry.indexOf('=');
	if (eq < 1) return null;
	const key = entry.slice(0, eq);
	const value = entry.slice(eq + 1);
	const def = amenities.find((a) => a.key === key);
	if (!def || def.visibility === 'members') return null;
	if (def.kind === 'bool' && (value === 'true' || value === 'false'))
		return { key, value: value === 'true' };
	if (def.kind === 'enum' && def.options.some((o) => o.value === value)) return { key, value };
	return null;
}

export function amenityValueLabel(def: AmenityDef, value: unknown): string | undefined {
	if (value === undefined || value === null) return undefined;
	if (def.kind === 'bool') return value ? 'Yes' : 'No';
	if (def.kind === 'enum') return def.options.find((o) => o.value === value)?.label;
	return String(value);
}
