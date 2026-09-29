# Feature: favorites

**Owns:** `apps/api/src/features/favorites`, `FavoriteButton.svelte`, `/me` page "Saved" tab.

Personal, private bookmarks. `PUT/DELETE /me/favorites/:placeId`, idempotent. Cascade on user or place delete.
Reviews/ratings were intentionally left out of v1; if added, they get their own feature folder, not this one.
