#!/bin/sh
# Dump the database and, if a backup bucket is set, upload the dump to it. GitHub Actions runs this every day
# (.github/workflows/backup.yml). You can also run it by hand. It needs `pg_dump`; the upload needs the `aws` CLI.
# Settings: the Backups rows in docs/configuration.md (plus DATABASE_URL).
# Restore: gunzip -c tercero-<date>.sql.gz | psql "$DATABASE_URL"
set -eu
: "${DATABASE_URL:?DATABASE_URL is required}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
KEEP_DAYS="${KEEP_DAYS:-30}"
mkdir -p "$BACKUP_DIR"
name="tercero-$(date -u +%Y%m%d-%H%M%S).sql.gz"
file="$BACKUP_DIR/$name"
# pg_dump compresses the file itself. Behind a pipe to gzip, a dump that breaks off halfway would look like a good one.
pg_dump --no-owner --no-privileges --compress=6 --file="$file" "$DATABASE_URL" || { rm -f "$file"; exit 1; }

if [ -z "${BACKUP_S3_BUCKET:-}" ]; then
	echo "backup ok (local only): $file"
	exit 0
fi
# Settings that S3-compatible stores (Garage, R2, B2, MinIO) need. Newer AWS CLIs add checksums and
# virtual-host addressing by default, and many of these stores reject both.
export AWS_REQUEST_CHECKSUM_CALCULATION=when_required AWS_RESPONSE_CHECKSUM_VALIDATION=when_required
AWS_CONFIG_FILE="$(mktemp)"
export AWS_CONFIG_FILE
printf '[default]\ns3 =\n    addressing_style = path\n' > "$AWS_CONFIG_FILE"
endpoint=""
[ -z "${BACKUP_S3_ENDPOINT:-}" ] || endpoint="--endpoint-url $BACKUP_S3_ENDPOINT"
# shellcheck disable=SC2086
aws s3 cp $endpoint "$file" "s3://$BACKUP_S3_BUCKET/tercero/$name"
cutoff=$(date -u -d "-$KEEP_DAYS days" +%Y-%m-%dT%H:%M:%S 2>/dev/null || date -u -v-"$KEEP_DAYS"d +%Y-%m-%dT%H:%M:%S)
# shellcheck disable=SC2086
old=$(aws s3api list-objects-v2 $endpoint --bucket "$BACKUP_S3_BUCKET" --prefix tercero/ \
	--query "Contents[?LastModified<'$cutoff'].Key" --output text)
for key in $old; do
	[ "$key" = "None" ] || aws s3 rm $endpoint "s3://$BACKUP_S3_BUCKET/$key"
done
echo "backup ok: s3://$BACKUP_S3_BUCKET/tercero/$name"
