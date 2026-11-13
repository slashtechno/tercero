# Running it

What to do after the app is live: backups, drift checks, and routine care.

## Backups

A GitHub Actions job (`.github/workflows/backup.yml`) backs up the database every day. It runs `scripts/backup.sh`:
`pg_dump`, then an upload to an S3 bucket. Nothing runs on your own machines.

1. Create a **private** bucket for backups. A dump holds emails, so never use the public photo bucket.
2. In the repository, open *Settings → Secrets and variables → Actions*. Add these secrets: `DATABASE_URL`,
   `BACKUP_S3_BUCKET`, `BACKUP_S3_ENDPOINT`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION`.
3. Open *Actions → backup → Run workflow* once. Check that a file appears in the bucket.

The job deletes dumps older than 30 days (`KEEP_DAYS`). To restore into an empty database, run
`gunzip -c tercero-<date>.sql.gz | psql -v ON_ERROR_STOP=1 "$DATABASE_URL"`. This was tested: a dump restored with the same
row counts, and the search column came back. Restore into a new Neon branch or a scratch database first, and check
the counts, before you point the app at it.
Any S3 service works (Garage, R2, Backblaze B2, AWS). Neon also keeps its own short restore window.

## Checks to run now and then

- **Admin → Maintenance** — finds drift caused outside the app. It reports accounts deleted in the sign-in provider's
  dashboard, photos whose file is missing from the storage bucket, and stored files that no photo uses. Run the
  checks now and then, and after you edit either dashboard by hand. Each check is read-only. Delete what it finds
  one record at a time.
- `bun run db:doctor` — consistency report (aging queues, communities without an admin, …). `--fix` applies the unambiguous repairs. Add a check to
  `tools/db-doctor/src/checks.ts` when a new failure mode shows up. FK cascades in the database prevent orphans.
