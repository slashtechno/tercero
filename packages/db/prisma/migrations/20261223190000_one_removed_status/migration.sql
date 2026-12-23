-- A place that closed and one that was archived are now both "removed": not on the app, and staff can bring it back.
ALTER TABLE "Place" ALTER COLUMN "status" DROP DEFAULT;
ALTER TYPE "PlaceStatus" RENAME TO "PlaceStatus_old";
CREATE TYPE "PlaceStatus" AS ENUM ('PUBLISHED', 'REMOVED');
ALTER TABLE "Place" ALTER COLUMN "status" TYPE "PlaceStatus"
  USING (CASE WHEN "status" = 'PUBLISHED' THEN 'PUBLISHED' ELSE 'REMOVED' END)::"PlaceStatus";
ALTER TABLE "Place" ALTER COLUMN "status" SET DEFAULT 'PUBLISHED';
DROP TYPE "PlaceStatus_old";

-- The history keeps the status in its detail.
UPDATE "PlaceEvent" SET "detail" = jsonb_set("detail", '{from}', '"REMOVED"') WHERE "detail"->>'from' IN ('ARCHIVED', 'CLOSED');
UPDATE "PlaceEvent" SET "detail" = jsonb_set("detail", '{to}', '"REMOVED"') WHERE "detail"->>'to' IN ('ARCHIVED', 'CLOSED');
