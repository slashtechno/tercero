import { getDb } from '@tercero/db';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// The MCP address with the dev sign-in and a real database; skipped without DATABASE_URL.
process.env.AUTH_PROVIDER = 'dev';
process.env.NODE_ENV = 'test';

describe.skipIf(!process.env.DATABASE_URL)('mcp', async () => {
	const { app } = await import('./app.ts');
	const { auth } = await import('./middleware/context.ts');
	const db = getDb();
	const stamp = Date.now();
	const [member, moderator] = [`mcp-member-${stamp}`, `mcp-mod-${stamp}`];
	let placeId = '';
	let communityId = '';

	const post = (user: string | null, method: string, params: object = {}) =>
		app.request('/staff/mcp', {
			method: 'POST',
			headers: {
				'content-type': 'application/json',
				accept: 'application/json, text/event-stream',
				...(user && { 'x-dev-user': user }),
			},
			body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
		});
	async function call(method: string, params?: object) {
		const text = await (await post(moderator, method, params)).text();
		return JSON.parse(text.match(/^data: (.*)$/m)?.[1] ?? text).result;
	}
	const tool = (name: string, args: object) => call('tools/call', { name, arguments: args });

	beforeAll(async () => {
		for (const user of [member, moderator])
			await app.request('/me', { headers: { 'x-dev-user': user } });
		await db.user.updateMany({ where: { authSubject: moderator }, data: { role: 'MODERATOR' } });
		const at = { lat: 10, lng: 10 };
		const slug = `mcp-${stamp}`;
		const community = await db.community.create({
			data: { slug, name: slug, timezone: 'UTC', ...at },
		});
		communityId = community.id;
		const place = await db.place.create({
			data: { slug, name: 'MCP Café', communityId, categorySlug: 'cafe', ...at },
		});
		placeId = place.id;
	});
	afterAll(async () => {
		await db.suggestion.deleteMany({ where: { communityId } });
		await db.place.deleteMany({ where: { communityId } });
		await db.community.delete({ where: { id: communityId } });
		await db.user.deleteMany({ where: { authSubject: { in: [member, moderator] } } });
	});

	it("takes an AI app's token at this address only", async () => {
		const verify = vi.spyOn(auth, 'verifyRequest');
		const via = async (path: string) => {
			await app.request(path);
			return verify.mock.lastCall?.[1];
		};
		expect(await via('/staff/mcp')).toMatch(/^http.*\/staff\/mcp$/);
		for (const path of [
			'/me',
			'/staff/suggestions',
			'/staff/mcp/x',
			'/admin/users',
			'/public/health',
		])
			expect(await via(path), path).toBeUndefined();
		verify.mockRestore();
	});

	it('is for moderators, and tells an app where to sign in', async () => {
		expect((await post(member, 'tools/list')).status).toBe(403);
		const res = await post(null, 'tools/list');
		expect(res.status).toBe(401);
		const challenge = res.headers.get('www-authenticate') ?? '';
		const page = challenge.match(/resource_metadata="([^"]*)"/)?.[1] ?? '';
		const info = await (await app.request(new URL(page).pathname)).json();
		expect(info.resource).toMatch(/\/staff\/mcp$/);
		expect(challenge).toContain(`scope="${info.scopes_supported.join(' ')}"`);
	});

	it('offers no way to decide or publish', async () => {
		const names = (await call('tools/list')).tools.map((t: { name: string }) => t.name);
		expect(names.sort()).toEqual([
			'find_places',
			'get_place',
			'list_cities',
			'list_waiting_suggestions',
			'report_closed',
			'suggest_change',
			'suggest_place',
		]);
	});

	it('names the categories, and finds places by one', async () => {
		const { categories } = JSON.parse((await tool('list_cities', {})).content[0].text);
		expect(categories).toContainEqual({ slug: 'cafe', name: 'Café' });
		const find = async (category: string) =>
			JSON.parse((await tool('find_places', { cityId: communityId, category })).content[0].text)
				.places;
		expect(await find('cafe')).toMatchObject([{ id: placeId, categorySlug: 'cafe' }]);
		expect(await find('museum')).toEqual([]);
	});

	it('sends only what differs, with its source, and leaves the place alone', async () => {
		const source = { url: 'https://example.com/visit', quote: 'Free Wi-Fi for guests' };
		const change = { name: 'MCP Café', attributes: { wifi: true } };
		const sent = await tool('suggest_change', { placeId, change, source });
		const { suggestionId } = JSON.parse(sent.content[0].text);
		const saved = await db.suggestion.findUniqueOrThrow({ where: { id: suggestionId } });
		expect(saved).toMatchObject({ status: 'PENDING', payload: { attributes: { wifi: true } } });
		expect(saved.note).toContain(source.url);
		expect(JSON.parse((await tool('get_place', { placeId })).content[0].text).attributes).toEqual(
			{},
		);

		// One day alone would close the other six.
		const monday = { hours: { mon: [{ open: '09:00', close: '17:00' }] } };
		expect(await tool('suggest_change', { placeId, change: monday, source })).toMatchObject({
			isError: true,
		});

		const same = await tool('suggest_change', { placeId, change: { name: 'MCP Café' }, source });
		expect(same).toMatchObject({
			isError: true,
			content: [{ text: 'The place already says this' }],
		});

		const again = await tool('suggest_change', { placeId, change, source });
		expect(JSON.parse(again.content[0].text).reviewerWarnings).toEqual([
			{ kind: 'also_suggested', suggestionId },
		]);

		const waiting = await tool('list_waiting_suggestions', { cityId: communityId });
		expect(waiting.content[0].text).toContain(suggestionId);
		expect(waiting.content[0].text).not.toMatch(/submittedBy|"note"/);
	});
});
