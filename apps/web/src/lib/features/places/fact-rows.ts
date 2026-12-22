import { type Facts, topics } from '@tercero/shared';

/** What is known about a place, one row per topic: what it has, what it does not have, and the note. */
export const factRows = (facts: Facts) =>
	topics
		.map((t) => ({
			topic: t,
			has: t.facts.filter((f) => facts[f.key] === true),
			lacks: t.facts.flatMap((f) => (f.no && facts[f.key] === false ? [f.no] : [])),
			note: facts[t.key],
		}))
		.filter((r) => r.has.length || r.lacks.length || r.note);
