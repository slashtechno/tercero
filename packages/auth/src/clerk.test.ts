import { createHmac, generateKeyPairSync, sign } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { clerkAuthProvider } from './providers/clerk.ts';

// The real Clerk library checks tokens signed here. Only the download of Clerk's public keys is replaced.
const SITE = 'https://site.example';
const APP_ADDRESS = `${SITE}/api/staff/mcp`;
const ISSUER = 'https://clerk.site.example';
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const keys = [{ ...publicKey.export({ format: 'jwk' }), kid: 'key1', alg: 'RS256', use: 'sig' }];

const WEBHOOK_KEY = Buffer.from('webhook signing key');
const options = {
	secretKey: 'sk_live_test',
	publishableKey: `pk_live_${btoa('clerk.site.example$')}`,
	authorizedParties: [SITE],
};
const provider = clerkAuthProvider({
	...options,
	webhookSecret: `whsec_${WEBHOOK_KEY.toString('base64')}`,
});

/** The label that Clerk puts in the header of a website session. */
const SESSION = { cat: 'cl_B7d4PD111AAA' };

function token(typ: string, claims: object, header = {}) {
	const now = Math.floor(Date.now() / 1000);
	const part = (v: object) => Buffer.from(JSON.stringify(v)).toString('base64url');
	const body = `${part({ alg: 'RS256', typ, kid: 'key1', ...header })}.${part({
		iss: ISSUER,
		sub: 'user_1',
		iat: now - 5,
		nbf: now - 5,
		exp: now + 60,
		...claims,
	})}`;
	return `${body}.${sign('RSA-SHA256', Buffer.from(body), privateKey).toString('base64url')}`;
}
const websiteToken = (azp = SITE) => token('JWT', { azp, sid: 'sess_1' }, SESSION);
/** Without scopes, because some AI apps ask for none. */
const appToken = (claims: object) =>
	token('at+jwt', { client_id: 'client_1', jti: 'oat_1', ...claims });

const who = (bearer: string, appAddress?: string) =>
	provider.verifyRequest(
		new Request(APP_ADDRESS, { headers: { authorization: `Bearer ${bearer}` } }),
		appAddress,
	);
const user = { provider: 'clerk', subject: 'user_1' };

beforeEach(() => {
	vi.spyOn(console, 'warn').mockImplementation(() => {});
	vi.stubGlobal('fetch', async () => Response.json({ keys }));
});
afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

it('accepts a sign-in on our website, and only there', async () => {
	expect(await who(websiteToken())).toEqual(user);
	expect(await who(websiteToken('https://other.example'))).toBeNull();
	expect(await who(websiteToken(), APP_ADDRESS)).toBeNull();
});

it("accepts an AI app's token only at the address it was made for", async () => {
	expect(await who(appToken({ aud: APP_ADDRESS }), APP_ADDRESS)).toEqual(user);
	expect(await who(appToken({ aud: APP_ADDRESS }))).toBeNull();
	expect(await who(appToken({ aud: 'https://other.example' }), APP_ADDRESS)).toBeNull();
	expect(await who(appToken({}), APP_ADDRESS)).toBeNull();
});

it('knows where people let an app in', () => {
	expect(provider.oauthIssuer).toBe(ISSUER);
});

/** A webhook as Clerk sends it, signed with `key`. */
function webhook(event: object, key = WEBHOOK_KEY) {
	const body = JSON.stringify(event);
	const [id, time] = ['msg_1', String(Math.floor(Date.now() / 1000))];
	const signature = createHmac('sha256', key).update(`${id}.${time}.${body}`).digest('base64');
	return new Request(`${SITE}/api/public/account-notices`, {
		method: 'POST',
		headers: { 'svix-id': id, 'svix-timestamp': time, 'svix-signature': `v1,${signature}` },
		body,
	});
}

it('reads which account was deleted, only from a webhook that Clerk signed', async () => {
	const deletion = { type: 'user.deleted', data: { id: 'user_1', object: 'user', deleted: true } };
	expect(await provider.readNotice(webhook(deletion))).toEqual({ deleted: 'user_1' });
	expect(
		await provider.readNotice(webhook({ type: 'user.updated', data: { id: 'user_1' } })),
	).toEqual({});
	expect(await provider.readNotice(webhook(deletion, Buffer.from('another key')))).toBeNull();
	expect(await clerkAuthProvider(options).readNotice(webhook(deletion))).toBeNull();
});
