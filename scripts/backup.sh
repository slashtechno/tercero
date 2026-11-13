#!/bin/sh
# Backup for the free-tier setup. Run it from cron on the homelab, for example once a day:
#   0 3 * * *  DATABASE_URL=... BACKUP_DIR=/srv/tercero-backups /path/to/scripts/backup.sh
# It needs `pg_dump`. For the optional copy to Garage (or any S3 store) it also needs `rclone`.
#   BACKUP_DIR      where dumps go (default ./backups)
#   KEEP_DAYS       delete dumps older than this (default 30)
#   RCLONE_DEST     optional, for example "garage:tercero-backups". Copies the dumps there.
#   RCLONE_PHOTOS   optional, for example "r2:tercero-photos garage:tercero-photos-mirror".
#                   Two remotes: source, then destination. Copies the photos.
# Restore: gunzip -c dump.sql.gz | psql "$DATABASE_URL"
set -eu
: "${DATABASE_URL:?DATABASE_URL is required}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
KEEP_DAYS="${KEEP_DAYS:-30}"
mkdir -p "$BACKUP_DIR"
file="$BACKUP_DIR/tercero-$(date +%Y%m%d-%H%M%S).sql.gz"
pg_dump --no-owner --no-privileges "$DATABASE_URL" | gzip > "$file"
# A dump smaller than 1 KB means pg_dump failed quietly.
[ "$(wc -c < "$file")" -gt 1024 ] || { echo "backup too small: $file" >&2; rm -f "$file"; exit 1; }
find "$BACKUP_DIR" -name 'tercero-*.sql.gz' -mtime +"$KEEP_DAYS" -delete
[ -z "${RCLONE_DEST:-}" ] || rclone copy "$BACKUP_DIR" "$RCLONE_DEST"
# shellcheck disable=SC2086
[ -z "${RCLONE_PHOTOS:-}" ] || rclone copy $RCLONE_PHOTOS
echo "backup ok: $file"
