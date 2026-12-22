import { z } from 'zod';
import { parseBounds } from '../geo/parse.ts';
import {
	applyFactsPatch,
	diffFacts,
	factsPatchSchema,
	factsSchema,
	isFact,
} from '../registries/facts.ts';
import { weeklyHoursSchema } from '../time/hours.ts';
import { idSchema, latLngSchema, paginationSchema, slugSchema } from './common.ts';

export const placeStatuses = ['PUBLISHED', 'ARCHIVED', 'CLOSED'] as const;
export type PlaceStatus = (typeof placeStatuses)[number];

/** True for absolute http(s) URLs only; the web renders a place's website as a link only when this holds. */
export function isWebUrl(value: string): boolean {
	try {
		const { protocol } = new URL(value);
		return protocol === 'http:' || protocol === 'https:';
	} catch {
		return false;
	}
}

/** Field rules without defaults: shared by the full and the partial schema. */
const placeFields = {
	name: z
		.string({ error: 'Give the place a name' })
		.trim()
		.min(2, 'Name must be at least 2 characters')
		.max(120, 'Name must be at most 120 characters'),
	categorySlug: z.string({ error: 'Pick a category' }).min(1, 'Pick a category').pipe(slugSchema),
	description: z.string().trim().max(2000),
	address: z.string().trim().max(240),
	location: latLngSchema,
	website: z
		.string()
		.trim()
		.max(300)
		.refine((v) => v === '' || isWebUrl(v), 'Use a full web address starting with https://'),
	phone: z.string().trim().max(40),
	attributes: factsSchema,
	/** null = unknown. */
	hours: weeklyHoursSchema.nullable(),
	tagSlugs: z.array(slugSchema).max(20),
};

/** The plain text columns: copied as they are between a form, a suggestion and the database. */
export const placeTextFields = ['name', 'description', 'address', 'website', 'phone'] as const;
export type PlaceTextField = (typeof placeTextFields)[number];

/** Fields a human fills in. Used for NEW_PLACE suggestions; optional fields default to empty. */
export const placeDetailsSchema = z.object({
	...placeFields,
	description: placeFields.description.default(''),
	address: placeFields.address.default(''),
	website: placeFields.website.default(''),
	phone: placeFields.phone.default(''),
	attributes: placeFields.attributes.default({}),
	hours: placeFields.hours.default(null),
	tagSlugs: placeFields.tagSlugs.default([]),
});
export type PlaceDetails = z.infer<typeof placeDetailsSchema>;

/**
 * Partial update (UPDATE_PLACE suggestions, staff PATCH). Built from the default-free rules on purpose:
 * `placeDetailsSchema.partial()` would fill every omitted field with its default and blank real data.
 */
export const placePatchSchema = z
	.object({ ...placeFields, attributes: factsPatchSchema })
	.partial();
export type PlacePatch = z.infer<typeof placePatchSchema>;

/** The place after a change. Fields the patch does not name stay as they are, fact by fact. */
export function applyPlacePatch(current: PlaceDetails, patch: PlacePatch): PlaceDetails {
	const { attributes, ...fields } = patch;
	return {
		...current,
		...fields,
		attributes: applyFactsPatch(current.attributes, attributes ?? {}),
	};
}

/** The names of what a patch sets, one per field and one per fact: `phone`, `attributes.wifi`. */
export function patchKeys({ attributes, ...fields }: PlacePatch): string[] {
	return [
		...Object.keys(fields),
		...Object.keys(attributes ?? {}).map((fact) => `attributes.${fact}`),
	];
}

/** Only what differs between two versions of a place; `{}` when nothing does. The opposite of `applyPlacePatch`. */
export function diffPlace(before: PlaceDetails, after: PlaceDetails): PlacePatch {
	const comparable = (v: unknown, key: string) =>
		JSON.stringify(key === 'tagSlugs' ? [...(v as string[])].sort() : v);
	const { attributes, ...fields } = after;
	const patch: PlacePatch = Object.fromEntries(
		Object.entries(fields).filter(
			([k, v]) => comparable(v, k) !== comparable(before[k as keyof PlaceDetails], k),
		),
	);
	const facts = diffFacts(before.attributes, attributes);
	return Object.keys(facts).length ? { ...patch, attributes: facts } : patch;
}

export const placeSorts = ['name', 'distance', 'relevance'] as const;

/**
 * Every sort pages with a keyset `cursor`: `name` (default) by name, `relevance` (needs `q`) by rank and
 * `distance` (needs `near`) by distance, each with the id as tie-breaker.
 */
const factFilterSchema = z.string().refine(isFact, 'Not a known fact');

export const placeListQuerySchema = paginationSchema.extend({
	q: z.string().trim().max(80).optional(),
	category: slugSchema.optional(),
	tag: slugSchema.optional(),
	/** Facts that must be true, such as `wifi` or `free`. */
	has: z.array(factFilterSchema).or(factFilterSchema).optional(),
	near: z
		.string()
		.regex(/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/)
		.optional(),
	/** Only places inside this box: what a map shows. */
	within: z
		.string()
		.refine((b) => parseBounds(b) !== null, 'Not a map area')
		.optional(),
	communityId: idSchema.optional(),
	sort: z.enum(placeSorts).optional(),
	/** `true` keeps only places whose known hours say they are open now (unknown hours are excluded). */
	openNow: z.enum(['true']).optional(),
});
export type PlaceListQuery = z.infer<typeof placeListQuerySchema>;

/** The same filters as the list, without paging or sorting: the map asks for every match at once. */
export const placePinsQuerySchema = placeListQuerySchema.omit({
	cursor: true,
	limit: true,
	sort: true,
});
export type PlacePinsQuery = z.infer<typeof placePinsQuerySchema>;

/** A place about to be added, to look for one that is already listed. */
export const similarPlacesQuerySchema = z.object({
	name: z.string().trim().min(1).max(120),
	lat: z.coerce.number().min(-90).max(90),
	lng: z.coerce.number().min(-180).max(180),
});

export const placeEventKinds = ['CREATED', 'UPDATED', 'STATUS_CHANGED', 'MERGED'] as const;
export type PlaceEventKind = (typeof placeEventKinds)[number];
/** The log of changes to places. Every filter is optional. */
export const placeEventQuerySchema = paginationSchema.extend({
	communityId: idSchema.optional(),
	placeId: idSchema.optional(),
	kind: z.enum(placeEventKinds).optional(),
});

export const placeIdParam = z.object({ placeId: idSchema });
export const placeStatusSchema = z.object({ status: z.enum(placeStatuses) });
/** Staff create: a place published at once, without a suggestion. */
export const placeCreateSchema = z.object({ communityId: idSchema, place: placeDetailsSchema });
export const placeMergeSchema = z.object({ intoPlaceId: idSchema });
