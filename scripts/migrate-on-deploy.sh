#!/bin/sh
# Runs during the API build on Vercel: apply migrations and reference data, so a deploy needs no manual step.
# Only for production builds. Previews and local builds (no DATABASE_URL, or VERCEL_ENV=preview) skip it,
# so a pull request can never change the production database.
if [ -z "$DATABASE_URL" ] || [ "$VERCEL_ENV" = "preview" ]; then
	echo "migrate-on-deploy: skipped"
	exit 0
fi
cd "$(dirname "$0")/.." && bun run db:bootstrap
