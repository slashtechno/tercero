/** "1 place", "3 places". Pass `many` for irregular plurals. */
export function plural(n: number, one: string, many = `${one}s`): string {
	return `${n} ${n === 1 ? one : many}`;
}

/** "a", "a and b", "a, b and 2 more": at most `max` items are named. */
export function listText(items: string[], max = items.length): string {
	const named = items.slice(0, max);
	const rest = items.length - named.length;
	if (rest) return `${named.join(', ')} and ${rest} more`;
	return named.length < 2 ? named.join('') : `${named.slice(0, -1).join(', ')} and ${named.at(-1)}`;
}
