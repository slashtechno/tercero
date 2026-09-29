import { type Ctx, findLikelyDuplicates } from '@tercero/core';
import type { Suggestion } from '@tercero/db';

export type RuleHits = {
	hardReject: boolean;
	duplicates: { id: string; name: string; distanceKm: number }[];
	hasLinks: boolean;
	tooShort: boolean;
	/** Fields touched by an UPDATE_PLACE, used to judge risk (hours/wifi are low risk; name/location are high). */
	touched: string[];
	notes: string[];
};

const HIGH_RISK_FIELDS = new Set(['name', 'location', 'categorySlug', 'website', 'phone']);

/** Deterministic checks. Cheap, explainable, and the first thing a reviewer sees. */
export async function runRules(ctx: Ctx, s: Suggestion): Promise<RuleHits> {
	const payload = s.payload as Record<string, unknown>;
	const text = JSON.stringify(payload);
	const hits: RuleHits = {
		hardReject: false,
		duplicates: [],
		hasLinks: /https?:\/\//i.test(String(payload.description ?? '')),
		tooShort: false,
		touched: [],
		notes: [],
	};

	if (s.type === 'NEW_PLACE') {
		const name = String(payload.name ?? '');
		const location = payload.location as { lat: number; lng: number } | undefined;
		hits.tooShort = name.trim().length < 3;
		if (location)
			hits.duplicates = (await findLikelyDuplicates(ctx, s.communityId, { name, location })).map(
				(d) => ({ id: d.id, name: d.name, distanceKm: d.distanceKm }),
			);
		if (hits.duplicates.some((d) => d.distanceKm < 0.02))
			hits.notes.push('near-exact duplicate of an existing place');
	}
	if (s.type === 'UPDATE_PLACE') {
		hits.touched = Object.keys(payload).flatMap((k) =>
			k === 'attributes'
				? Object.keys((payload.attributes as object) ?? {}).map((a) => `attributes.${a}`)
				: [k],
		);
		if (hits.touched.some((f) => HIGH_RISK_FIELDS.has(f)))
			hits.notes.push('touches high-risk fields');
	}
	if (/\b(viagra|casino|crypto giveaway)\b/i.test(text)) {
		hits.hardReject = true;
		hits.notes.push('spam keyword');
	}
	return hits;
}

export const isHighRisk = (touched: string[]) => touched.some((f) => HIGH_RISK_FIELDS.has(f));
