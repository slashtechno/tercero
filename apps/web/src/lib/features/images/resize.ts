import { imageLimits } from '@tercero/shared';

/** Downscale + re-encode in the browser so uploads stay small and the server never needs sharp. */
export async function prepareImage(
	file: File,
): Promise<{ blob: Blob; width: number; height: number }> {
	const bitmap = await createImageBitmap(file);
	const scale = Math.min(1, imageLimits.maxEdgePx / Math.max(bitmap.width, bitmap.height));
	const width = Math.round(bitmap.width * scale);
	const height = Math.round(bitmap.height * scale);
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	canvas.getContext('2d')?.drawImage(bitmap, 0, 0, width, height);
	bitmap.close();
	const blob = await new Promise<Blob | null>((resolve) =>
		canvas.toBlob(resolve, 'image/webp', 0.85),
	);
	if (!blob) throw new Error('Could not encode image');
	if (blob.size > imageLimits.maxBytes) throw new Error('Image is too large even after resizing');
	return { blob, width, height };
}
