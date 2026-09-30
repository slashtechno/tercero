import { z } from 'zod';

/**
 * Amenity registry — the ONLY place an amenity is defined.
 * Adding an entry here automatically adds it to: the Place.attributes validation schema,
 * the suggestion diff schema, the place page, the edit form, and the list filters.
 * Removing one: delete the entry; existing JSON values are ignored (never crash on unknown keys).
 */
export type AmenityDef =
	| { key: string; label: string; kind: 'bool'; icon: string; group: AmenityGroup }
	| {
			key: string;
			label: string;
			kind: 'enum';
			icon: string;
			group: AmenityGroup;
			options: readonly { value: string; label: string }[];
	  }
	| {
			key: string;
			label: string;
			kind: 'text';
			icon: string;
			group: AmenityGroup;
			placeholder: string;
	  };

export type AmenityGroup = 'basics' | 'comfort' | 'access';

export const amenityGroups: Record<AmenityGroup, string> = {
	basics: 'Basics',
	comfort: 'Comfort',
	access: 'Access',
};

export const amenities = [
	{ key: 'wifi', label: 'Wi-Fi', kind: 'bool', icon: 'wifi', group: 'basics' },
	{ key: 'restroom', label: 'Restroom', kind: 'bool', icon: 'restroom', group: 'basics' },
	{ key: 'outlets', label: 'Power outlets', kind: 'bool', icon: 'plug', group: 'basics' },
	{
		key: 'cost',
		label: 'Cost to stay',
		kind: 'enum',
		icon: 'coins',
		group: 'basics',
		options: [
			{ value: 'free', label: 'Free' },
			{ value: 'purchase', label: 'Purchase expected' },
			{ value: 'paid', label: 'Paid entry' },
		],
	},
	{
		key: 'noise',
		label: 'Noise level',
		kind: 'enum',
		icon: 'volume',
		group: 'comfort',
		options: [
			{ value: 'quiet', label: 'Quiet' },
			{ value: 'moderate', label: 'Moderate' },
			{ value: 'lively', label: 'Lively' },
		],
	},
	{
		key: 'seating',
		label: 'Seating',
		kind: 'enum',
		icon: 'chair',
		group: 'comfort',
		options: [
			{ value: 'none', label: 'None' },
			{ value: 'limited', label: 'Limited' },
			{ value: 'plenty', label: 'Plenty' },
		],
	},
	{ key: 'outdoor', label: 'Outdoor space', kind: 'bool', icon: 'sun', group: 'comfort' },
	{
		key: 'food',
		label: 'Food & drink',
		kind: 'enum',
		icon: 'cup',
		group: 'comfort',
		options: [
			{ value: 'none', label: 'None' },
			{ value: 'drinks', label: 'Drinks' },
			{ value: 'snacks', label: 'Snacks' },
			{ value: 'meals', label: 'Meals' },
		],
	},
	{
		key: 'accessible',
		label: 'Wheelchair accessible',
		kind: 'bool',
		icon: 'accessible',
		group: 'access',
	},
	{ key: 'transit', label: 'Near public transit', kind: 'bool', icon: 'bus', group: 'access' },
	// Opening hours are a structured Place field (time/hours.ts), not an amenity.
] as const satisfies readonly AmenityDef[];

export type AmenityKey = (typeof amenities)[number]['key'];

function fieldSchema(def: AmenityDef) {
	switch (def.kind) {
		case 'bool':
			return z.boolean();
		case 'enum':
			return z.enum(def.options.map((o) => o.value) as [string, ...string[]]);
		case 'text':
			return z.string().trim().max(200);
	}
}

/** Every amenity is optional: "unknown" is a valid, honest state for community data. */
export const amenitiesSchema = z
	.object(Object.fromEntries(amenities.map((a) => [a.key, fieldSchema(a).optional()])))
	.strip();

export type Amenities = z.infer<typeof amenitiesSchema>;

/**
 * Reads stored attributes JSON: keeps only registry keys with valid values, in registry order. Unknown keys and
 * values a registry change made invalid are dropped (treated as unknown) instead of failing the whole place.
 */
export function parseAmenities(raw: unknown): Amenities {
	const input = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
	const out: Record<string, unknown> = {};
	for (const a of amenities) {
		const r = fieldSchema(a).safeParse(input[a.key]);
		if (r.success) out[a.key] = r.data;
	}
	return out as Amenities;
}

export function amenityValueLabel(def: AmenityDef, value: unknown): string | undefined {
	if (value === undefined || value === null) return undefined;
	if (def.kind === 'bool') return value ? 'Yes' : 'No';
	if (def.kind === 'enum') return def.options.find((o) => o.value === value)?.label;
	return String(value);
}
