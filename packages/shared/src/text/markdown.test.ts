import { expect, it } from 'vitest';
import { plainText } from './markdown.ts';

it('gives the words alone on one line', () => {
	expect(plainText('**Open** *very* late\nupstairs\n\n- tea\n- cake\n  - pie\n\n> so good')).toBe(
		'Open very late upstairs tea cake pie so good',
	);
	expect(plainText('')).toBe('');
});

it('leaves what is not supported as typed', () => {
	const typed = '2 * 3 * 4 my_file_name [a](https://x.test) https://y.test <b>hi</b> & more';
	expect(plainText(typed)).toBe(typed);
	expect(plainText('# Big\n\n<script>alert(1)</script>')).toBe('# Big <script>alert(1)</script>');
});
