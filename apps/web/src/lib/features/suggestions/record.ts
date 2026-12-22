import { plural } from '$lib/format/text.ts';

/** How a member's earlier suggestions were decided: "3 suggestions approved, 1 rejected". */
export const recordText = (r: { approved: number; rejected: number }) =>
	r.approved + r.rejected
		? `${plural(r.approved, 'suggestion')} approved, ${r.rejected} rejected`
		: 'no suggestions decided yet';
