# Operations

What to do after the app is live. Setup is in [deploying](deploying.md).

## Backups

A GitHub Actions job (`.github/workflows/backup.yml`) backs up the database every day. It runs `scripts/backup.sh`:
`pg_dump`, then an upload to an S3 bucket. Nothing runs on your own machines.

1. Create a **private** bucket for backups. A dump holds emails, so never use the public photo bucket.
2. In the repository, open *Settings → Secrets and variables → Actions*. Add these secrets: `DATABASE_URL`,
   `BACKUP_S3_BUCKET`, `BACKUP_S3_ENDPOINT`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION`.
3. Open *Actions → backup → Run workflow* once. Check that a file appears in the bucket.

The job deletes dumps older than 30 days (`KEEP_DAYS`). Any S3 service works (Garage, R2, Backblaze B2, AWS). Neon also
keeps its own short restore window.

### Restore
Restore into an empty database. Use a new Neon branch or a scratch database first, and compare row counts before you
point the app at it:
```
gunzip -c tercero-<date>.sql.gz | psql -v ON_ERROR_STOP=1 "$DATABASE_URL"
```
A test restore matched every row count, and the generated search column came back. Run this once before you need it.

## Drift checks
The app can disagree with the outside world: an account deleted in the Clerk dashboard, a photo file removed from the
bucket, or a file with no photo record. Run *Admin → Maintenance* now and then, and after editing either dashboard by
hand. Each check is read-only and lists what it found. Delete the items one at a time. There is no bulk delete.

`bun run db:doctor` reports data problems in the database (aging review queues, communities with no admin, and others).
`bun run db:doctor --fix` applies the safe repairs. To add a check, edit `tools/db-doctor/src/checks.ts`.

## Routine
| How often | Do |
|---|---|
| Weekly | Review the queue. Check *Actions → backup* is green. |
| Monthly | Run *Admin → Maintenance*. Merge dependency update pull requests (Dependabot opens them; CI must pass). |
| After changing Clerk or the bucket | Run *Admin → Maintenance*. |
| Before you rely on a backup | Restore it into a scratch database once. |
