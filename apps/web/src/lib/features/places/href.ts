/** The page of a place. */
export const placeHref = (p: { slug: string; community: { slug: string } }) =>
	`/c/${p.community.slug}/p/${p.slug}`;
