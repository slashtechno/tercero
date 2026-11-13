import { DomainError } from './errors.ts';

/**
 * Every status that changes over time has ONE table of allowed moves, here. Services call `assertMove` before they
 * write a status. A move that is not listed is refused with 409. `transitions.test.ts` fails if a service writes a
 * status without calling it. To add a status or a move, edit the table and its test, nothing else.
 */
export const moves = {
	/** Merged places are final (`assertNotMerged`). An archived place can only be restored. */
	place: {
		PUBLISHED: ['CLOSED', 'ARCHIVED'],
		CLOSED: ['PUBLISHED', 'ARCHIVED'],
		ARCHIVED: ['PUBLISHED'],
	},
	/** The decision is claimed in one conditional write (PENDING → decision). A failed apply rolls back to PENDING. */
	suggestion: {
		PENDING: ['APPROVED', 'REJECTED', 'WITHDRAWN'],
		APPROVED: ['PENDING'],
		REJECTED: ['PENDING'],
		WITHDRAWN: [],
	},
	/** A decision on a photo is made once. A published photo can still be taken down. */
	image: {
		PENDING: ['APPROVED', 'REJECTED'],
		APPROVED: ['REJECTED'],
		REJECTED: [],
	},
} as const;

type Machine = keyof typeof moves;

/** Throws CONFLICT unless `from → to` is listed for `machine`. Staying in the same state is not a move. */
export function assertMove(machine: Machine, from: string, to: string, what: string = machine) {
	const allowed = (moves[machine] as Record<string, readonly string[]>)[from] ?? [];
	if (!allowed.includes(to))
		throw new DomainError(
			'CONFLICT',
			`This ${what} is already ${from.toLowerCase()} and cannot become ${to.toLowerCase()}`,
		);
}
