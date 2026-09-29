# ADR-0004: Image uploads pass through the API
**Status:** accepted 2026-09-29

**Decision.** The browser resizes to ≤ 2048 px WebP (≤ 3 MB) and POSTs multipart to the API, which validates and calls `StorageProvider.put`. No presigned URLs.

**Why.** One client code path for `local`, `s3` and `vercel-blob`; Vercel Blob has no S3-style presigned PUT, so a presigned design would have forked the client. 3 MB fits Vercel's 4.5 MB body limit and keeps the server free of image processing.

**Consequences.** Upload bandwidth flows through the API; revisit with presigned S3 uploads if images become large or numerous.
