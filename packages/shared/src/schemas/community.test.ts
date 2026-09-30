import { describe, expect, it } from 'vitest';
import { communityPatchSchema } from './community.ts';

describe('communityPatchSchema', () => {
	it('keeps only the fields that were sent (no defaults filled in)', () => {
		expect(communityPatchSchema.parse({ name: 'Oakland' })).toEqual({ name: 'Oakland' });
	});
});
