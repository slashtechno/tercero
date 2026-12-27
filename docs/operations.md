# Operations

What to do after the app is live. Setup is in [deploying](deploying.md).

## Backups

Backups are optional and off until you add the secrets below. Until then the job fails every night. Neon keeps only a short restore window of its own. A GitHub Actions job (`.github/workflows/backup.yml`) backs up the database every day. It runs `scripts/backup.sh`:
`pg_dump`, then an upload to an S3 bucket. Nothing runs on your own machines.

1. Create a **private** bucket for backups. A dump holds emails, so never use the public photo bucket.
2. In the repository, open *Settings → Secrets and variables → Actions*. Add `DATABASE_URL` and the *Backups* rows
   of [configuration](configuration.md#backups) as secrets. Use the **direct** connection string: `pg_dump` can fail through Neon's pooler.
3. Open *Actions → backup → Run workflow* once. Check that a file appears in the bucket.

The job deletes dumps older than `KEEP_DAYS` days. Any S3 service works (Garage, R2, Backblaze B2, AWS).

Know the limits. The job stores your production `DATABASE_URL` as a GitHub secret. GitHub switches off scheduled
workflows on a public repo after 60 days without activity, so check *Actions* now and then (the weekly routine below).
The dump covers the database only. Photos live in the photo bucket, so use that service's own versioning or copy it.

### Restore
Restore into an empty database. Use a new Neon branch or a scratch database first, and compare row counts before you
point the app at it:
```
gunzip -c tercero-<date>.sql.gz | psql -v ON_ERROR_STOP=1 "$DATABASE_URL"
```
A test restore matched every row count, and the generated search column came back. Run this once before you need it.

## Drift checks
The app can disagree with the outside world: an account deleted in Clerk whose notice never arrived, a photo file removed from the
bucket, or a file with no photo record. Run *Admin → Maintenance* now and then, and after editing either dashboard by
hand. Each check is read-only and lists what it found. *Delete* removes one item, *Delete all* removes everything on the list.

`bun run db:doctor` reports data problems in the database (aging review queues, no admin at all, and others).
`bun run db:doctor --fix` applies the safe repairs. To add a check, edit `tools/db-doctor/src/checks.ts`.

## Routine
| How often | Do |
|---|---|
| Weekly | Review the queue. Check *Actions → backup* is green. |
| Monthly | Run *Admin → Maintenance*. Update dependencies when you want to: `bun update`, then `bun run check`. |
| After changing something by hand in Clerk or the bucket | Run *Admin → Maintenance*. |
| After moving to another Clerk instance or sign-in provider | Leave the accounts in *Admin → Maintenance* alone: they are people who have not signed in again yet ([why](roles-and-auth.md#how-sign-in-works)). |
| Before you rely on a backup | Restore it into a scratch database once. |
