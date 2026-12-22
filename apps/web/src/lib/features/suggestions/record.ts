/** How a member's earlier suggestions were decided: "3 approved, 1 rejected". */
export const recordText = (r: { approved: number; rejected: number }) =>
	r.approved + r.rejected ? `${r.approved} approved, ${r.rejected} rejected` : 'first suggestion';
