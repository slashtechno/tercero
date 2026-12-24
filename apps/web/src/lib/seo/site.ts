import { brand } from '@tercero/shared';

/** The full title of a page: "Page · Tercero". Pass no parts for the home title. */
export function pageTitle(...parts: (string | undefined)[]): string {
	const named = parts.filter(Boolean);
	return named.length ? [...named, brand.name].join(' · ') : `${brand.name} · ${brand.tagline}`;
}

/** An absolute URL on the public site. `origin` is PUBLIC_WEB_ORIGIN; a trailing slash on it is ignored. */
export function absoluteUrl(origin: string, path: string): string {
	return `${origin.replace(/\/$/, '')}${path}`;
}

/** Search results and link previews cut text off around here, so descriptions are trimmed to fit. */
export function clip(text: string, max = 160): string {
	const flat = text.replace(/\s+/g, ' ').trim();
	return flat.length <= max ? flat : `${flat.slice(0, max - 1).trimEnd()}…`;
}

/** The size of the pictures for shared links, which every app shows whole. `pwa-assets.config.ts` makes the logo this size. */
export const shareSize = { width: 1200, height: 630 };
