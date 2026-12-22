import type { PlaceEventKind, Prisma } from '@tercero/db';
import type { PlaceDetails, PlaceStatus } from '@tercero/shared';
import type { Ctx } from '../context.ts';

/** Who caused a change: the acting user (reviewer or staff) and, if any, the approved suggestion. */
export type Actor = { userId: string | null; suggestionId?: string };

/** `PlaceEvent.detail` per kind. Old rows may lack fields; readers must tolerate that. */
export type PlaceEventDetail = {
	/** The place as it was first entered. */
	CREATED: { after: PlaceDetails };
	/** Changed fields only, in placePatchSchema shape (one fact at a time, null = unknown). */
	UPDATED: { before: Record<string, unknown>; after: Record<string, unknown> };
	STATUS_CHANGED: { from: PlaceStatus; to: PlaceStatus };
	MERGED: { role: 'source' | 'target'; otherPlaceId: string; otherName: string };
};

export function recordEvent<K extends PlaceEventKind>(
	ctx: Ctx,
	placeId: string,
	kind: K,
	detail: PlaceEventDetail[K],
	actor: Actor,
) {
	return ctx.repos.placeEvents.create({
		placeId,
		kind,
		detail: detail as Prisma.InputJsonValue,
		actorId: actor.userId,
		suggestionId: actor.suggestionId ?? null,
	});
}
