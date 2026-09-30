import { describe, expect, it } from 'vitest';
import { sniffImageType } from './service.ts';

const bytes = (...parts: (string | number[])[]) =>
	new Uint8Array(
		parts.flatMap((p) => (typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : p)),
	);

describe('sniffImageType', () => {
	it('recognizes WebP only with the WEBP marker, not any RIFF file', () => {
		expect(sniffImageType(bytes('RIFF', [1, 2, 3, 4], 'WEBP'))).toBe('image/webp');
		expect(sniffImageType(bytes('RIFF', [1, 2, 3, 4], 'WAVE'))).toBeNull();
	});
	it('recognizes JPEG and PNG', () => {
		expect(sniffImageType(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
		expect(sniffImageType(bytes([0x89], 'PNG'))).toBe('image/png');
	});
});
