import { Marked, type Token } from 'marked';

/**
 * Longer text (descriptions and notes) is Markdown: bold, italics, lists and quotes. `Markdown.svelte` draws those and shows
 * everything else, such as links, images and HTML, as typed. Nothing turns the text into HTML, so there is nothing to sanitize.
 */
const markdown = new Marked({ gfm: true, breaks: true });

export type MarkdownToken = Token;
export const parseMarkdown = (text: string): MarkdownToken[] => markdown.lexer(text);

function wordsOf(token: MarkdownToken): string {
	switch (token.type) {
		case 'paragraph':
		case 'blockquote':
		case 'list_item':
			return ` ${(token.tokens ?? []).map(wordsOf).join('')} `;
		case 'list':
			return token.items.map(wordsOf).join('');
		case 'strong':
		case 'em':
			return (token.tokens ?? []).map(wordsOf).join('');
		case 'text':
			return token.tokens?.map(wordsOf).join('') ?? token.text;
		case 'escape':
			return token.text;
		case 'br':
			return ' ';
		default:
			return token.raw;
	}
}

/** The words without the marks, on one line: for emails, link previews and lists. */
export const plainText = (text: string) =>
	parseMarkdown(text).map(wordsOf).join('').replace(/\s+/g, ' ').trim();
