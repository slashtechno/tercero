# Photos

A member uploads a photo. A moderator approves it. It then shows on the place page.

## What users see
- **Place page:** a swipeable row of photos. Tap one for a full-screen view (swipe, arrow keys, Esc). The first photo is
  also the share preview image. With no photo, or a photo that fails to load, the page shows the category tile.
- **Upload:** *Add photo* on a place page. The browser shrinks the image first. The photo stays hidden until review,
  and the uploader gets an inbox notice with the result.
- **Moderator:** *Staff → Photos* shows the queue with *Approve* and *Reject*. An approved photo goes after the ones already there. Reject deletes the file and the record, so nothing keeps serving it. Published photos are under *Photos* on the place's staff page: delete one, or make it the cover.
- **Errors:** too many pending photos, a full gallery, a wrong file type, or "Photo storage is not available. Try again
  later."

## How it works
1. `resize.ts` (web) scales the image to `imageLimits.maxEdgePx` and re-encodes it as WebP.
2. `ImageUploader.svelte` posts the file to `POST /me/images/places/:placeId`.
3. `uploadPlaceImage` (`packages/core/src/images/service.ts`) checks the file's real type from its first bytes, its size,
   the place status (not merged, not archived), the per-place cap and the member's pending cap. It writes the database
   row `PENDING`, then calls `StorageProvider.put`. If storage fails, the row is removed and the API answers 503.
4. A moderator's decision calls `moderateImage`, sets the status and sends the notice. Only `APPROVED` photos are
   returned for the place.
5. Public responses turn the stored key into a URL with `publicUrl(key)`.

Limits are `imageLimits` in `packages/shared/src/schemas/image.ts` and `MAX_PENDING_IMAGES` in `service.ts`. The same
limits run in the browser and on the server.

## Storage
`STORAGE_PROVIDER` selects where files go (`packages/storage/src/factory.ts`).

| Value | Files go to | Use |
|---|---|---|
| unset or `none` | nowhere: photos are off | the default; also a safe way to pause storage (for example during a bucket move) |
| `local` | a folder on the API host, served by `/public/files/*` | local dev, Docker |
| `s3` | any S3-compatible bucket | Vercel and any production |

The bucket must allow public reads, because pages link straight to the files. Options: Garage (self-hosted, must be
reachable from the internet), Cloudflare R2, Backblaze B2. Variables are in [configuration](configuration.md). To
switch stores, copy the files yourself first. Nothing migrates them.

**With photos off** the API starts and logs one warning. Pages load and show the category tile. Uploads answer 503
("Photo uploads are turned off right now"). Deleting a place still works and leaves any stored files where they are.
The admin file checks answer 503. To pause storage, unset `STORAGE_PROVIDER` (or set `none`) and redeploy. To turn it
back on, set it again. Photos already approved show again once the same bucket is back. On Vercel, `local` stops the
API on purpose: its disk is temporary.

## When something fails
| Failure | Result |
|---|---|
| Storage down at upload | 503 with a clear message; nothing half-saved |
| Storage down at delete | the row goes, the file stays; *Admin → Maintenance* lists leftover files |
| A photo record whose file is missing | *Admin → Maintenance* lists it |
| A photo URL fails in the browser | the category tile shows instead |

## What it touches
- Deleting a place removes its photo rows, then the files.
- Merging places moves the photos to the surviving place, after its own.
- Only staff can delete a photo.

## Change it
- **New storage vendor:** a file in `packages/storage/src/providers/`, a `case` in `factory.ts`, and its variables in
  `packages/config/src/spec.ts`.
