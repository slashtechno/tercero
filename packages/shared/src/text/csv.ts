/**
 * Minimal RFC 4180 CSV writer. Cells that a spreadsheet would treat as a formula (= + - @, tab, CR) are
 * prefixed with a quote character so exported community data cannot execute in Excel/Sheets. Numbers are
 * written as-is (a negative longitude is not a formula).
 */
export function csvCell(value: unknown): string {
	let s = value === null || value === undefined ? '' : String(value);
	if (typeof value === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
	return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

export function toCsv<T>(
	rows: T[],
	columns: { header: string; value: (row: T) => unknown }[],
): string {
	const lines = [columns.map((c) => csvCell(c.header)).join(',')];
	for (const row of rows) lines.push(columns.map((c) => csvCell(c.value(row))).join(','));
	return `${lines.join('\r\n')}\r\n`;
}
