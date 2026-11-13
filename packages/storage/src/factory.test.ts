import { expect, it } from 'vitest';
import { createStorageProvider } from './factory.ts';

it('turns storage off when STORAGE_PROVIDER is unset or none', async () => {
	for (const value of [undefined, '', 'none']) {
		const storage = createStorageProvider(value === undefined ? {} : { STORAGE_PROVIDER: value });
		expect(storage.name).toBe('none');
		expect(storage.publicUrl('places/x.webp')).toBe('');
		await expect(storage.put('k', new Uint8Array(), 'image/webp')).rejects.toThrow('turned off');
		await expect(storage.delete('k')).resolves.toBeUndefined();
		await expect(storage.exists('k')).rejects.toThrow('turned off');
	}
});

it('rejects an unknown provider name', () => {
	expect(() => createStorageProvider({ STORAGE_PROVIDER: 'ftp' })).toThrow(
		'Unknown STORAGE_PROVIDER',
	);
});
