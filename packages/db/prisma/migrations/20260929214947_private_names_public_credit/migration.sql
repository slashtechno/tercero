-- AlterTable
ALTER TABLE "User" ADD COLUMN     "firstName" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "lastName" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "publicCredit" BOOLEAN NOT NULL DEFAULT true;

-- Hand-added backfill: displayName used to be the full name from the auth provider and was shown publicly.
-- Split it into the private first/last name and make the public name "First L.".
UPDATE "User"
SET "firstName" = split_part("displayName", ' ', 1),
    "lastName" = CASE WHEN position(' ' in "displayName") > 0
                      THEN substr("displayName", position(' ' in "displayName") + 1) ELSE '' END;
UPDATE "User"
SET "displayName" = "firstName" || ' ' || left("lastName", 1) || '.'
WHERE "lastName" <> '' AND "deletedAt" IS NULL;
