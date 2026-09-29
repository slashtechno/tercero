# Feature: images

**Owns:** `apps/api/src/features/images`, `apps/web/src/lib/features/images`, `packages/core/src/images`,
`packages/storage`, `packages/shared/src/schemas/image.ts`.

| Step | Where |
|---|---|
| Client resize to ≤ 2048px WebP, ≤ 3 MB | `resize.ts` (`prepareImage`) |
| Upload (multipart: file, width, height, alt) | `POST /me/images/places/:placeId` → `core.uploadPlaceImage` |
| Server checks | magic bytes, size, dimensions, per-place cap (`imageLimits`) |
| Storage | `StorageProvider.put(key)`; key `places/<placeId>/<uuid>.<ext>` |
| Moderation | uploads land `PENDING`; staff approve/reject/reorder under `/staff/…/images` |
| Deletion | always `core.deleteImage` → storage object then row. Place hard-delete removes objects first |
| Serving | `publicUrl(key)`; `local` provider serves via `/public/files/*` |

Providers (`STORAGE_PROVIDER`): `local` (dev, single box) · `s3` (R2 / MinIO / AWS) · `vercel-blob`.
Why uploads go through the API instead of presigned URLs: one client path for all providers and a 3 MB cap
keeps Vercel's 4.5 MB body limit comfortable. See ADR-0004.
