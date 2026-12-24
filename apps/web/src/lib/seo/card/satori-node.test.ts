import { expect, it } from 'vitest';
import { satoriNode } from './satori-node.ts';

it('reads what Svelte writes', () => {
	const html =
		'<!--[--><div style="font-size:20px"><!--[!--><span>Crisp &amp; &lt;Co></span> <i></i><!--]--></div><!--]-->';
	expect(satoriNode(html)).toEqual({
		type: 'div',
		props: {
			style: { fontSize: '20px' },
			children: [
				{ type: 'span', props: { children: ['Crisp & <Co>'] } },
				{ type: 'i', props: {} },
			],
		},
	});
});
