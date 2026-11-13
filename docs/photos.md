# Photos

This page answers how a photo gets from a phone to a place page, what the size and type limits are, how review works, where the files live, and what breaks when storage does.

## From a phone to a place page

1. **The browser shrinks the file.** `apps/web/src/lib/features/images/resize.ts` draws the image on a canvas, scaled to fit the edge limit, and re-encodes it as WebP at quality 0.85. The API never receives a full-size phone photo, and the server needs no image library.
2. **The uploader sends multipart.** `ImageUploader.svelte` posts `file`, `width`, `height` and `alt` to `POST /me/images/places/:placeId`. The place name is the alt text; the server cuts it to 200 characters.
3. **The server checks the bytes, not the name.** `packages/core/src/images/service.ts` reads the file signature and accepts only JPEG, PNG or WebP.
4. **The row is written before the file.** The key is `places/<placeId>/<uuid>.<ext>`. If the process dies between the two writes, you get a record without a file, which Admin → Maintenance reports.
5. **The photo waits for review.** A member upload lands as `PENDING`, so the place page keeps showing the old set. Only `APPROVED` rows are read for a place (`packages/db/src/repositories/places.ts`), in `sortOrder`.
6. **The place page renders it.** `ImageGallery.svelte` shows a swipeable row of thumbnails; tapping one opens `Lightbox.svelte` (arrow keys, swipe, Esc). The first photo also becomes the page's `og:image`.

## Limits

The numbers live in `imageLimits` in `packages/shared/src/schemas/image.ts` and are enforced client and server.

| Limit | Value |
|---|---|
| Largest file | 3 MiB |
| Longest edge | 2048 px |
| Accepted types | JPEG, PNG, WebP |
| Photos per place | 20 |
| Pending photos per member | 10 |

The API body limit is the file limit plus 64 KiB of multipart overhead. Anything larger gets `413` with `TOO_LARGE`.

Each check answers with a plain message: `Image too large`, `Unsupported image type`, `Width and height must be whole pixels up to 2048`, `This place has the maximum number of images`, or, at the pending cap, `You have 10 photos waiting for review. Please try again once some are reviewed.` That last one is `429`.

## Moderation

Staff open the queue in Staff, which reads `GET /staff/images/pending`. Approve or reject sends `POST /staff/images/:id/status`; reorder sends `POST /staff/images/reorder` with the place and its photo ids in the new order. Ids from another place fail instead of moving.

Approve and reject both notify the uploader in the in-app inbox, but never the moderator who made the decision, and never when the status already matched. A rejected photo keeps its row and its file; it just stops appearing on the place page.

## Where files are stored

Uploads always go through the API. There are no presigned URLs and no vendor code in the web app — see [decisions 0004](decisions.md#0004).

| Provider | Files go to | Public URL |
|---|---|---|
| `local` | `STORAGE_LOCAL_DIR` on the API host | `<API_PUBLIC_URL>/public/files/<key>`, served by `GET /public/files/*` |
| `s3` | `S3_BUCKET` at `S3_ENDPOINT` | `<S3_PUBLIC_BASE_URL>/<key>` |

The S3 provider talks to any S3-compatible store through `aws4fetch`: Garage, R2, B2, MinIO, AWS. The bucket must allow public reads, because the app links straight to objects. Only the local provider serves files itself; with `s3`, `/public/files/*` answers 404 and your bucket or CDN does the work.

Both providers implement `StorageProvider` in `packages/storage/src/provider.ts`: `put`, `delete`, `list`, `exists`, `publicUrl`, and an optional `serve`.

## Which service to use

Vercel has no disk, so photos need an object store that the API reaches over the internet, with a public read URL.

| Service | Free tier | Notes |
|---|---|---|
| Garage (self-hosted) | Free | Works today. The internet must reach it, through a tunnel or port forward. Put a CDN in front for caching. |
| Cloudflare R2 | 10 GB, no download fees | Nothing to run at home. Includes a CDN. |
| Backblaze B2 | 10 GB | Free downloads through the Cloudflare partnership. |

## When storage is down

The rest of the app keeps working. Photo features lose a step.

- **Upload:** the write fails, the record is rolled back, and the request answers `503` with `Photo storage is not available. Try again later.` No half-made photo appears.
- **Delete:** the record goes first, so the photo leaves the app even if the file cannot be removed. The file stays in the bucket and Admin → Maintenance lists it.
- **Place delete:** the same order. Records go, then objects, and a failed object delete is logged rather than blocking the delete.
- **Reading:** a photo that fails to load is dropped, so the gallery shows `No photos yet` instead of broken images, and a list row falls back to the category tile.
- **S3 deadlines:** each request to the store gives up after 8 seconds, so a self-hosted one that is off fails fast instead of hanging until the platform kills the request. `exists` throws on a 403 or 500 rather than reporting "missing", so a credentials problem never looks like a lost file.

Failover between two stores is not built. It would need a record of which store holds which file — see [decisions 0020](decisions.md#0020).

## Switch storage

Set `STORAGE_PROVIDER` to `local` or `s3` and fill that provider's variables. The names, defaults and required conditions are in `packages/config/src/spec.ts`; `docs/configuration.md` is generated from it.

- On Vercel, use `s3`. The `local` provider writes to the API host's disk, which only works on a single Docker box or VPS.
- In production, the API refuses to boot if `STORAGE_PROVIDER=local` and `API_PUBLIC_URL` still points at localhost. See `apps/api/src/env.ts`.
- There is no Vercel Blob provider, and nothing in `packages/storage` copies objects between stores. Copy the bucket or the upload folder yourself before you switch, or existing photos keep pointing at the old store.
- To add a vendor, write one file in `packages/storage/src/providers/`, add one `case` in `factory.ts`, and add its variables to `packages/config/src/spec.ts`. Callers do not change.

## Remove photos

- A member can delete their own photo while it is still `PENDING` (`DELETE /me/images/:id`). Once it is approved, the request answers `403`.
- Staff can delete any photo (`DELETE /staff/images/:id`).
- Deleting a place removes its photo records, then their files.
- Admin → Maintenance lists photos whose file is gone (`GET /admin/maintenance/photos`) and stored files that no record points at (`GET /admin/maintenance/files`). You delete one file at a time with `DELETE /admin/maintenance/files`. Each check only reads; nothing is cleaned up in bulk.

See [decisions 0014](decisions.md#0014) for why the Blob provider was dropped.
