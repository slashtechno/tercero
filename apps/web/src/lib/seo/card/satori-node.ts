import { ELEMENT_NODE, type Node, parse, TEXT_NODE } from 'ultrahtml';

/** What satori draws: the shape of a React element, without React. */
type SatoriNode = { type: string; props: Record<string, unknown> };

/** The characters Svelte escapes when it writes HTML. `&amp;` goes last, so `&amp;lt;` stays the text `&lt;`. */
const plain = (text: string) =>
	text.replaceAll('&lt;', '<').replaceAll('&quot;', '"').replaceAll('&amp;', '&');

/** `font-size:20px;color:red` as `{ fontSize: '20px', color: 'red' }`. */
function styleOf(css: string) {
	const rules = css.split(';').filter((rule) => rule.includes(':'));
	return Object.fromEntries(
		rules.map((rule) => {
			const colon = rule.indexOf(':');
			const name = rule.slice(0, colon).trim();
			const camelCase = name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
			return [camelCase, rule.slice(colon + 1).trim()];
		}),
	);
}

function convert(node: Node): SatoriNode | string | undefined {
	if (node.type === TEXT_NODE) return node.value.trim() ? plain(node.value) : undefined;
	if (node.type !== ELEMENT_NODE) return undefined;
	const { style, ...attributes } = node.attributes as Record<string, string>;
	const children = (node.children as Node[]).map(convert).filter((c) => c !== undefined);
	return {
		type: node.name,
		props: {
			...attributes,
			...(style && { style: styleOf(style) }),
			// Satori counts an empty list as "many children" and then asks for `display:flex`.
			...(children.length && { children }),
		},
	};
}

/** The HTML that Svelte wrote for a component with one root element, as satori wants it. */
export function satoriNode(html: string): SatoriNode {
	const root = (parse(html).children as Node[]).find((n) => n.type === ELEMENT_NODE);
	return convert(root as Node) as SatoriNode;
}
