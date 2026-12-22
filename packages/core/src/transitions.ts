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
	/** A decision is final. It is claimed in one conditional write, in one transaction with what it changes. */
	suggestion: {
		PENDING: ['APPROVED', 'REJECTED', 'WITHDRAWN'],
		APPROVED: [],
		REJECTED: [],
		WITHDRAWN: [],
	},
	/** A photo that is turned down or taken down is deleted, so it has no status for that. */
	image: {
		PENDING: ['APPROVED'],
		APPROVED: [],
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
