import { staffApi } from '$features/staff/api.ts';
import { confirmAction } from '$ui';

/** Asks, then deletes a photo. Resolves to whether it was deleted. */
export async function deletePhoto(id: string, placeName: string): Promise<boolean> {
	const yes = await confirmAction({
		title: 'Delete photo?',
		body: `It is removed from ${placeName} for good.`,
		action: 'Delete',
		tone: 'danger',
	});
	if (yes) await staffApi.deleteImage(id);
	return yes;
}
