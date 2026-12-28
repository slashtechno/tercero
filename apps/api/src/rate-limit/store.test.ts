import type { Store } from 'hono-rate-limiter';
import { describe, expect, it, vi } from 'vitest';
import { failOpen } from './store.ts';

const broken: Store = {
	increment: () => Promise.reject(new Error('down')),
	decrement: () => Promise.reject(new Error('down')),
	resetKey: () => Promise.reject(new Error('down')),
};

describe('failOpen', () => {
	it('lets a request through when the store fails', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const store = failOpen(broken);
		expect((await store.increment('a')).totalHits).toBe(1);
		await expect(store.decrement('a')).resolves.toBeUndefined();
	});
});
