import { Capacitor } from '@capacitor/core';

/**
 * Hands a generated file (e.g. a CSV export) to the user.
 * Web: a normal browser download. Native: WebViews ignore downloads, so the file is written to the app's cache
 * with @capacitor/filesystem and offered through the system share sheet (Save to Files, Drive, email, …).
 * Returns false if the user dismissed the share sheet.
 */
export async function saveFile(filename: string, text: string, mimeType: string): Promise<boolean> {
	if (!Capacitor.isNativePlatform()) {
		const url = URL.createObjectURL(new Blob([text], { type: mimeType }));
		const a = Object.assign(document.createElement('a'), { href: url, download: filename });
		a.click();
		URL.revokeObjectURL(url);
		return true;
	}
	const [{ Directory, Encoding, Filesystem }, { Share }] = await Promise.all([
		import('@capacitor/filesystem'),
		import('@capacitor/share'),
	]);
	const { uri } = await Filesystem.writeFile({
		path: filename,
		data: text,
		directory: Directory.Cache,
		encoding: Encoding.UTF8,
	});
	try {
		await Share.share({ title: filename, files: [uri] });
		return true;
	} catch {
		return false;
	}
}
