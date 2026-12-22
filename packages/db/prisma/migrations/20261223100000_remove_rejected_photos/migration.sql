-- Rejecting a photo deletes it. Remove the status, and the records from before that. Their files are listed in
-- Admin → Maintenance.
DELETE FROM "PlaceImage" WHERE "status" = 'REJECTED';
ALTER TYPE "ImageStatus" RENAME TO "ImageStatus_old";
CREATE TYPE "ImageStatus" AS ENUM ('PENDING', 'APPROVED');
ALTER TABLE "PlaceImage" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "PlaceImage" ALTER COLUMN "status" TYPE "ImageStatus" USING ("status"::text::"ImageStatus");
ALTER TABLE "PlaceImage" ALTER COLUMN "status" SET DEFAULT 'PENDING';
DROP TYPE "ImageStatus_old";

-- Every inbox message about a suggestion says whether a moderator corrected it.
UPDATE "Notification" SET "payload" = "payload" || '{"edited": false}'
WHERE "kind" = 'suggestion_reviewed' AND NOT "payload" ? 'edited';
