import { brand } from '@tercero/shared';
import { describe, expect, it } from 'vitest';
import { robotsTxt, sitemapLimit, sitemapXml } from './crawl.ts';
import { placeJsonLd } from './place-schema.ts';
import { absoluteUrl, clip, pageTitle } from './site.ts';

const place = {
	name: 'Café <One>',
	description: '',
	address: '1 Main St',
	lat: 1,
	lng: 2,
	website: '',
	phone: '',
	hours: null,
	images: [],
};

describe('seo helpers', () => {
	it('builds titles, urls and clipped descriptions', () => {
		expect(pageTitle('Cafe', 'Town')).toBe(`Cafe · Town · ${brand.name}`);
		expect(pageTitle()).toContain(brand.name);
		expect(absoluteUrl('https://x.test/', '/a')).toBe('https://x.test/a');
		expect(clip('a  b\n c')).toBe('a b c');
		expect(clip('x'.repeat(200)).length).toBe(160);
	});

	it('lists the private paths and the sitemap in robots.txt', () => {
		const txt = robotsTxt('https://x.test/');
		expect(txt).toContain('Disallow: /c/*/suggest');
		expect(txt).toContain('Disallow: /staff');
		expect(txt).toContain('Sitemap: https://x.test/sitemap.xml');
	});

	it('escapes sitemap urls and caps the count', async () => {
		expect(await sitemapXml(['https://x.test/?a=1&b=2'])).toContain('a=1&amp;b=2');
		const many = Array.from({ length: sitemapLimit + 5 }, (_, i) => `https://x.test/${i}`);
		expect((await sitemapXml(many)).match(/<url>/g)).toHaveLength(sitemapLimit);
	});

	it('leaves unknown place fields out and turns weekly hours into opening specs', () => {
		const bare = placeJsonLd(place, 'https://x.test/p');
		expect(bare).not.toHaveProperty('telephone');
		expect(bare).not.toHaveProperty('openingHoursSpecification');
		const open = placeJsonLd(
			{
				...place,
				hours: {
					mon: [{ open: '09:00', close: '17:00' }],
					tue: [],
					wed: [],
					thu: [],
					fri: [],
					sat: [],
					sun: [],
					exceptions: [],
				},
			},
			'https://x.test/p',
		);
		expect(open.openingHoursSpecification).toEqual([
			{
				'@type': 'OpeningHoursSpecification',
				dayOfWeek: 'https://schema.org/Monday',
				opens: '09:00',
				closes: '17:00',
			},
		]);
	});
});
