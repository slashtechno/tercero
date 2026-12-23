import { z } from 'zod';
import { plainText } from '../text/markdown.ts';
import { suggestionTypeLabels, suggestionTypes } from './suggestion-types.ts';

/**
 * Notification kind registry: payload schema + how it reads, in one place. The same text is used for the
 * in-app inbox and for email (packages/notify). Adding a kind = add a schema + render entry here and call
 * `notify()` from the core service where the event happens.
 */
const decision = z.enum(['APPROVED', 'REJECTED']);
const placeRef = z.object({
	communitySlug: z.string(),
	placeSlug: z.string().nullable(),
	placeName: z.string(),
});

export const notificationSchema = z.discriminatedUnion('kind', [
	z.object({
		kind: z.literal('suggestion_reviewed'),
		payload: placeRef.extend({
			suggestionId: z.string(),
			type: z.enum(suggestionTypes),
			decision,
			reviewNote: z.string(),
			/** A moderator corrected it before approving. */
			edited: z.boolean(),
		}),
	}),
	z.object({
		kind: z.literal('image_reviewed'),
		payload: placeRef.extend({ imageId: z.string(), decision }),
	}),
	z.object({
		kind: z.literal('city_added'),
		/** `cityName` is what the member asked for. The city that covers it can have another name. */
		payload: z.object({ communitySlug: z.string(), cityName: z.string() }),
	}),
]);
export type NotificationInput = z.infer<typeof notificationSchema>;
export type NotificationKind = NotificationInput['kind'];

export type RenderedNotification = { title: string; body: string; path: string };

/** Human text for a notification. `path` is app-relative; email prefixes it with the public web origin. */
export function renderNotification(n: NotificationInput): RenderedNotification {
	if (n.kind === 'city_added')
		return {
			title: `${n.payload.cityName} is here now`,
			body: 'You asked for this city. Know a good place there? Add it.',
			path: `/c/${n.payload.communitySlug}`,
		};
	const p = n.payload;
	const path = p.placeSlug ? `/c/${p.communitySlug}/p/${p.placeSlug}` : '/me';
	const verdict = p.decision === 'APPROVED' ? 'approved' : 'not accepted';
	switch (n.kind) {
		case 'suggestion_reviewed':
			return {
				title: `Your suggestion was ${verdict}${n.payload.edited ? ' with changes' : ''}`,
				body: `${suggestionTypeLabels[n.payload.type]}: ${p.placeName}${n.payload.reviewNote ? `. Note: ${plainText(n.payload.reviewNote)}` : ''}`,
				path,
			};
		case 'image_reviewed':
			return { title: `Your photo was ${verdict}`, body: p.placeName, path };
	}
}

/** Parses a stored row; returns null for rows whose kind was since removed (never crash the inbox). */
export function parseNotification(row: {
	kind: string;
	payload: unknown;
}): NotificationInput | null {
	const r = notificationSchema.safeParse(row);
	return r.success ? r.data : null;
}
